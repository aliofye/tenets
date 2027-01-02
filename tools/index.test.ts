import { afterAll, describe, expect, it, setDefaultTimeout } from 'bun:test';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, symlinkSync, unlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { checksOf } from '../engine/check';
import { projectOf } from '../engine/project';
import { diskOf, madeUp } from '../engine/repo';
import { rulesOf } from '../engine/ruleList';
import { runTool } from '../engine/runTool';
import type { Files, Finding, Job, Pack } from '../engine/types';
import { hono, shadcn, structure, style, testing } from '../packs';

const linesOf = (found: Finding[]): string[] => found.map(({ file = '', says }) => `${file}: ${says}`).toSorted();
const filesOf = (found: Finding[]): string[] => found.map(({ file = '' }) => file);

// What holds any tool that does one of these jobs, today's or the next. What a linter has to find is in the packs' examples.
const PACKAGE = join(import.meta.dirname, '..');
const HOME = mkdtempSync(join(tmpdir(), 'tenets-tools-'));
setDefaultTimeout(60_000);
afterAll(() => {
  rmSync(HOME, { recursive: true, force: true });
});

/** A project that holds these files, with every tool set up as `tenets add` would, without installing a thing. */
const projectWith = (files: Files, more: Pack[] = [], isNew = false) => {
  const root = realpathSync(mkdtempSync(join(HOME, 'project-')));
  mkdirSync(join(root, 'node_modules/@aliofye'), { recursive: true });
  symlinkSync(PACKAGE, join(root, 'node_modules/@aliofye/tenets'));
  for (const name of ['@types', '.bin']) {
    symlinkSync(join(PACKAGE, 'node_modules', name), join(root, 'node_modules', name));
  }
  const all = { '.gitignore': 'node_modules\n', 'package.json': '{ "name": "samples", "type": "module" }\n', ...files };
  for (const [name, text] of Object.entries(all)) {
    mkdirSync(dirname(join(root, name)), { recursive: true });
    writeFileSync(join(root, name), text);
  }
  const project = projectOf({ ...madeUp(all), root }, { packs: [style(), ...more] });
  for (const { configure, begin } of project.tools) {
    configure?.(project);
    if (isNew) {
      begin?.(root);
    }
  }
  return { root, project, ask: async (job: Job) => project.repo.ask(job) };
};

describe.concurrent('the tool for', () => {
  it('formatting names a file that is not laid out as the rest, and lays it out', async () => {
    const { root, project, ask } = projectWith({ 'messy.ts': "  export const file = 'one'" });
    expect(filesOf(await ask('format'))).toContain('messy.ts');
    await Promise.all(project.tools.flatMap(({ fix }) => (fix ? [runTool(fix(project), root)] : [])));
    expect(readFileSync(join(root, 'messy.ts'), 'utf8')).toMatch(/^export const file = .one.;\n$/);
  });

  it('linting says what is wrong outside the tests, where a rule is off only for those', async () => {
    const cast = 'declare const wide: { a: number } | string;\nexport const narrow = wide as unknown as { a: number };\n';
    const { project } = projectWith({ 'cast.ts': cast, 'cast.test.ts': cast, 'tsconfig.json': '{ "compilerOptions": { "strict": true, "types": [] } }\n' });
    const found = await Promise.all(
      project.tenets
        .filter(({ id }) => id === 'typescript/recommended-rules')
        .flatMap(checksOf)
        .map(async ({ finds }) => finds(project.repo)),
    );
    const casts = found.flat().filter(({ says }) => says.includes('no-unsafe-type-assertion'));
    expect(casts.map(({ file }) => file)).toEqual(['cast.ts']);
  });

  it('linting holds to a rule of some files only those, and lets a component keep its handlers inside', async () => {
    const long = `export const route = () => {\n${Array.from({ length: 10 }, (_, at) => `  console.log(${at});\n`).join('')}};\n`;
    const inside = "export const Hello = () => {\n  const hello = () => console.log('hello');\n  return hello;\n};\n";
    const files = { 'server/http/routes/a.ts': long, 'examples/server/http/routes/a.ts': long, 'hello.tsx': inside, 'hello.ts': inside };
    const { ask } = projectWith(files, [structure(), hono()]);
    const all = await ask('lint');
    const found = all.filter(({ says }) => /max-statements|function-scoping/.test(says));
    expect(filesOf(found).toSorted()).toEqual(['hello.ts', 'server/http/routes/a.ts']);
  });

  it('linting asks for no newer JavaScript than the nearest tsconfig.json has', async () => {
    const last = 'declare const list: string[];\nexport const last = list[list.length - 1];\n';
    const { ask } = projectWith({
      'tsconfig.json': '{ "compilerOptions": { "strict": true, "target": "ES2019", "types": [] }, "exclude": ["new"] }\n',
      'new/tsconfig.json': '{ "compilerOptions": { "strict": true, "target": "ES2022", "types": [] } }\n',
      'old.ts': last,
      'new/one.ts': last,
    });
    const all = await ask('lint');
    expect(filesOf(all.filter(({ rule }) => rule === 'unicorn/prefer-at'))).toEqual(['new/one.ts']);
  });

  it('unused code names a file, an export and a package', async () => {
    const { ask } = projectWith({
      'package.json': '{ "name": "samples", "type": "module", "main": "main.ts", "dependencies": { "left": "1.0.0" } }\n',
      'main.ts': "import { used } from './parts';\n\nconsole.log(used);\n",
      'parts.ts': 'export const used = 1;\nexport const spare = 2;\n',
      'orphan.ts': 'export const orphan = 1;\n',
    });
    expect(linesOf(await ask('unused'))).toEqual([
      'orphan.ts: nothing uses this file',
      'package.json: nothing uses the package left',
      'parts.ts: nothing else uses spare',
    ]);
  });

  it('unused code knows what a package gives out by what it is built from', async () => {
    const files = {
      'package.json': '{ "name": "samples", "type": "module", "exports": { ".": { "types": "./dist/index.d.ts", "default": "./dist/esm/index.js" } } }\n',
      'src/index.ts': "export { one } from './one';\n",
      'src/one.ts': 'export const one = 1;\nexport const spare = 2;\n',
      'src/orphan.ts': 'export const orphan = 1;\n',
    };
    expect(linesOf(await projectWith(files).ask('unused'))).toEqual(['src/one.ts: nothing else uses spare', 'src/orphan.ts: nothing uses this file']);
  });

  it('unused code follows a page to its script, and what shadcn wrote to its packages', async () => {
    const files = {
      'package.json': '{ "name": "samples", "type": "module", "scripts": { "start": "bun main.ts" }, "dependencies": { "left": "1.0.0", "right": "1.0.0" } }\n',
      // Knip knows by it that the project is one of Bun's.
      'bun.lock': '{ "lockfileVersion": 1, "workspaces": { "": { "name": "samples" } } }\n',
      'main.ts': "import page from './web/index.html';\n\nBun.serve({ routes: { '/': page } });\n",
      'web/index.html': '<!doctype html>\n<html lang="en"><script type="module" src="./main.tsx"></script></html>\n',
      'web/main.tsx': "import 'left';\n",
      'components.json': '{ "aliases": { "ui": "@/components/ui" } }\n',
      'web/components/ui/button.tsx': "import 'right';\n",
    };
    expect(await projectWith(files, [shadcn()]).ask('unused')).toEqual([]);
  });

  it('unused code reads the report of an older Knip that the project has', async () => {
    const report = { files: ['orphan.ts'], issues: [{ file: 'package.json', optionalPeerDependencies: [{ name: 'left' }], enumMembers: {}, exports: [] }] };
    // Its own `.bin` is looked in first, as for a Knip of its own.
    const { root, ask } = projectWith({});
    unlinkSync(join(root, 'node_modules/.bin'));
    mkdirSync(join(root, 'node_modules/.bin'));
    writeFileSync(join(root, 'node_modules/.bin/knip'), `#!/bin/sh\necho '${JSON.stringify(report)}'\nexit 1\n`, { mode: 0o755 });
    expect(await ask('unused')).toEqual([
      { file: 'orphan.ts', says: 'nothing uses this file' },
      { file: 'package.json', says: 'uses left, which package.json names only as an optional peer' },
    ]);
  });

  it('formatting leaves the file of old breaks alone, whose layout is its own', async () => {
    const { ask } = projectWith({ 'tenets.baseline.json': '{\n      "own/one": { "a.ts": 1 } }\n' });
    expect(filesOf(await ask('format'))).not.toContain('tenets.baseline.json');
  });

  it('linting names every rule that is on, and what turned it on', async () => {
    const { project } = projectWith({ 'bunfig.toml': '[lint.rules]\nno-debugger = "off"\nno-alert = "error"\n' });
    const rules = await rulesOf(project);
    const on = new Map(rules.map(({ name, from }) => [name, from]));
    expect(on.get('typescript/no-explicit-any')).toBe('typescript/no-explicit-any');
    expect(on.get('no-alert')).toBe('bunfig.toml');
    expect(on.has('no-debugger')).toBe(false);
    // One of a preset's, which no tenet names.
    expect([on.has('no-dupe-keys'), on.get('no-dupe-keys')]).toEqual([true, undefined]);
    expect(on.has('no-await-in-loop')).toBe(false);
  });

  it('tests runs them, and says when one fails', async () => {
    const adding = (result: number) => ({ 'sum.test.ts': `import { expect, it } from 'bun:test';\n\nit('adds', () => expect(1 + 1).toBe(${result}));\n` });
    expect(await projectWith({}).ask('test')).toEqual([]);
    expect(await projectWith(adding(2)).ask('test')).toEqual([]);
    expect(await projectWith(adding(3)).ask('test')).toHaveLength(1);
    const slow = "import { expect, it } from 'bun:test';\n\nit('a \"late\" one', () => {\n  Bun.sleepSync(1100);\n  expect(1).toBe(1);\n});\n";
    expect(await projectWith({ 'late.test.ts': slow }).ask('test')).toMatchObject([
      { file: 'late.test.ts', rule: 'slow-test', says: expect.stringContaining('a "late" one') },
    ]);
  });

  it('tests runs only those a change affects, when that is all that is asked', async () => {
    const failing = (name: string) =>
      `import { expect, it } from 'bun:test';\nimport { ${name} } from './${name}';\n\nit('${name}', () => expect(${name}).toBe(0));\n`;
    const files = { 'one.ts': 'export const one = 1;\n', 'two.ts': 'export const two = 2;\n', 'one.test.ts': failing('one'), 'two.test.ts': failing('two') };
    const { root, project } = projectWith(files);
    const git = async (...args: string[]) => runTool(['git', '-c', 'user.name=t', '-c', 'user.email=t@example.com', ...args], root);
    const commits = { ...project, onlyAffected: true };
    const said = async () => {
      const found = await project.tools.find(({ job }) => job === 'test')?.finds(commits);
      return found?.map(({ says }) => says).join('\n');
    };
    await git('init', '-q');
    // Before the first commit there is nothing to compare with, so all of them run.
    const all = await said();
    for (const file of ['one.test.ts', 'two.test.ts']) {
      expect(all).toContain(file);
    }
    await git('add', '.');
    await git('commit', '-qm', 'one');
    expect(await said()).toBe('');
    writeFileSync(join(root, 'two.ts'), 'export const two = 3;\n');
    expect(await said()).toContain('two.test.ts');
    expect(await said()).not.toContain('one.test.ts');
  });

  it('types says where one is wrong, and what strict settings find besides, in a project that lacks those', async () => {
    const settings = '{\n  // Theirs\n  "compilerOptions": { "noEmit": true },\n  "include": ["*.ts"]\n}\n';
    const wrong = "export const one: number = 'one';\nexport const first = (names: string[]): string => names[0];\n";
    for (const files of [
      { 'tsconfig.json': settings, 'one.ts': wrong },
      { 'tsconfig.json': '{ "files": [], "references": [{ "path": "./part.json" }] }\n', 'part.json': settings, 'one.ts': wrong },
      {
        'tsconfig.json': '{ "files": [], "references": [{ "path": "./part.json" }] }\n',
        'part.json': '{ "compilerOptions": { "composite": true }, "include": ["*.ts"], "references": [{ "path": "./lib" }] }\n',
        'lib/tsconfig.json': '{ "compilerOptions": { "composite": true }, "include": ["*.ts"] }\n',
        'lib/two.ts': 'export const two = 2;\n',
        'one.ts': wrong,
      },
    ] as Files[]) {
      const { root, ask } = projectWith(files);
      expect(await ask('types')).toMatchObject([
        { file: 'one.ts', line: 1 },
        { file: 'one.ts', line: 2, rule: 'stricter' },
      ]);
      expect(readFileSync(join(root, 'tsconfig.json'), 'utf8')).toBe(files['tsconfig.json'] ?? '');
      expect(readdirSync(root).filter((name) => name.endsWith('.tsbuildinfo'))).toEqual([]);
    }
    const fresh = projectWith({ 'tsconfig.json': settings, 'one.ts': wrong }, [], true);
    expect(readFileSync(join(fresh.root, 'tsconfig.json'), 'utf8')).toMatch(/noUncheckedIndexedAccess/);
    const found = await fresh.ask('types');
    expect(found.map(({ rule }) => rule)).toEqual([undefined, undefined]);
  });

  it('linting says once that some of its rules need strict types', async () => {
    const files = { 'tsconfig.json': '{ "compilerOptions": { "strict": false } }\n', 'one.ts': 'export const one = 1;\n', 'two.ts': 'export const two = 2;\n' };
    expect(await projectWith(files).ask('lint')).toMatchObject([{ file: 'tsconfig.json', rule: 'stricter', says: expect.stringContaining('cannot work') }]);
  });

  it('unused code goes by the settings a project has for Knip, in any kind of file, and leaves them as they are', async () => {
    const code = { 'one.ts': 'export const one = 1;\n', 'two.ts': 'export const two = 2;\n' };
    const own: Files[] = [
      { 'knip.json': '{ "entry": "one.ts" } // ours\n' },
      { 'knip.ts': "export default () => ({ entry: ['one.ts'] });\n" },
      { 'package.json': '{ "name": "samples", "type": "module", "knip": { "entry": ["one.ts"] } }\n' },
    ];
    for (const files of own) {
      expect(filesOf(await projectWith({ ...code, ...files }).ask('unused'))).toEqual(['two.ts']);
    }
  });

  it('linting leaves out what a missing type brings with it, and comments for a linter of the project itself', async () => {
    const files = {
      'one.ts': "import { gone } from './gone';\n\nexport const size = gone.list.length;\n",
      'two.ts': '// eslint-disable-next-line their/rule -- theirs\nexport const two = 2;\n',
    };
    const besides = projectWith({ ...files, 'package.json': '{ "name": "samples", "type": "module", "devDependencies": { "eslint": "9.0.0" } }\n' });
    expect(await besides.ask('lint')).toEqual([]);
    expect(filesOf(await projectWith(files).ask('lint'))).toEqual(['two.ts']);
  });

  it("linting knows Chai's assertions in Vitest, and still one that checks nothing", async () => {
    const test = "import { expect, it } from 'vitest';\n\nit('adds', () => {\n  expect(1 + 1).to.equal(2);\n  expect(1 + 1);\n});\n";
    const found = await projectWith({ 'sum.test.ts': test }).ask('lint');
    expect(found.filter(({ says }) => says.includes('valid-expect'))).toMatchObject([{ line: 5 }]);
  });

  it('linting calls a question needless only where the settings of the project say so', async () => {
    const asks = "const names: string[] = [];\nconst sure: string = 'a';\n\nexport const first = (): string => (names[0] ?? 'b') + (sure ?? 'b');\n";
    const settings = '{ "compilerOptions": { "strict": true, "noUncheckedIndexedAccess": true }, "include": ["src"] }\n';
    const found = await projectWith({
      'tsconfig.json': settings,
      'src/one.ts': asks,
      'other/one.ts': asks,
      'part/tsconfig.json': settings,
      'part/src/one.ts': asks,
    }).ask('lint');
    const files = new Set(found.filter(({ rule }) => rule === 'typescript/no-unnecessary-condition').map(({ file }) => file));
    expect(files).toEqual(new Set(['src/one.ts', 'part/src/one.ts']));
  });

  it('types finds nothing wrong in Tenets for a project without the types of Bun', async () => {
    const ours = join(import.meta.dirname, '..');
    const files = ['index.ts', 'packs/index.ts', 'checks/index.ts', 'tools/index.ts'].map((file) => join(ours, file));
    const compilerOptions = {
      module: 'Preserve',
      target: 'ES2023',
      skipLibCheck: true,
      noEmit: true,
      allowImportingTsExtensions: true,
      types: ['node'],
      typeRoots: [join(ours, 'node_modules/@types')],
    };
    expect(await projectWith({ 'tsconfig.json': JSON.stringify({ compilerOptions, files }) }).ask('types')).toEqual([]);
  });

  it('unused code finds the config of Tenets in use in a project of workspaces, and takes no hint for an error', async () => {
    const files = {
      'package.json': '{ "name": "samples", "type": "module", "workspaces": ["packages/*"] }\n',
      'packages/a/package.json': '{ "name": "a", "type": "module", "main": "one.ts" }\n',
      'packages/a/one.ts': 'export const one = 1;\n',
      'packages/a/two.ts': 'export const two = 2;\n',
      'tenets.config.ts': 'export default {};\n',
    };
    for (const own of [
      '{ "workspaces": { "packages/a": {} } }\n',
      '{ "workspaces": { ".": {}, "packages/a": { "entry": "one.ts" } }, "treatConfigHintsAsErrors": true }\n',
    ]) {
      expect(filesOf(await projectWith({ ...files, 'knip.json': own }).ask('unused'))).toEqual(['packages/a/two.ts']);
    }
  });

  it('types are checked in each part of a project with no config at the top, and with none at all', async () => {
    const wrong = 'export const first = (names: string[]): string => names[0];\n';
    const parts = { 'packages/a/tsconfig.json': '{ "compilerOptions": { "noEmit": true } }\n', 'packages/a/one.ts': wrong };
    expect(await projectWith(parts).ask('types')).toMatchObject([{ file: 'packages/a/one.ts', line: 1, rule: 'stricter' }]);
    const ignores: Pack = { name: 'theirs', about: 'theirs', ignores: () => ['packages/a'] };
    expect(await projectWith({ ...parts, 'packages/b/tsconfig.json': '{}\n', 'packages/b/one.ts': 'export const one = 1;\n' }, [ignores]).ask('types')).toEqual(
      [],
    );
    expect(await projectWith({ 'one.ts': wrong }).ask('types')).toMatchObject([{ file: 'one.ts', line: 1, rule: 'stricter' }]);
  });

  it('types take a comment that expects what only strict settings find, and no other', async () => {
    const line = (body: string) => `// @ts-expect-error the list is never empty\n${body}\n`;
    const files = {
      'tsconfig.json': '{ "compilerOptions": { "strict": true } }\n',
      'one.ts': line('export const first = (names: string[]): string => names[0];'),
    };
    expect(await projectWith(files).ask('types')).toEqual([]);
    expect(await projectWith({ ...files, 'one.ts': line('export const one = 1;') }).ask('types')).toMatchObject([{ file: 'one.ts', line: 1 }]);
  });

  it('no job looks at an installed package, also where git does not ignore it', async () => {
    const { root, ask } = projectWith({ '.gitignore': '', 'lib/node_modules/theirs/one.ts': 'export   let one: any = 1;debugger;\n' });
    const found = await Promise.all((['lint', 'format', 'unused'] as const).map(ask));
    expect(found.flat().filter(({ file = '' }) => file !== 'package.json')).toEqual([]);
    spawnSync('git', ['init', '-q'], { cwd: root });
    expect(diskOf(root).files.toSorted()).toEqual(['.gitignore', 'package.json']);
  });

  it('every job leaves the files of a project as they are', async () => {
    const files: Files = {
      'tsconfig.json': '{ "compilerOptions": {} }\n',
      'knip.json': '{}\n',
      'bunfig.toml': '[install]\nexact = true\n',
      'one.ts': 'export const one = 1;\n',
    };
    const { root, ask } = projectWith(files);
    await Promise.all((['lint', 'format', 'unused', 'types'] as const).map(ask));
    for (const [name, text] of Object.entries(files)) {
      expect(readFileSync(join(root, name), 'utf8')).toBe(text);
    }
    expect(readdirSync(root).toSorted()).toEqual([...Object.keys(files), '.gitignore', 'package.json', 'node_modules'].toSorted());
  });
});

// By itself, since it changes what the other tests would see of the computer.
it('the tests may take as long as the testing pack says, and it names the files that took longest, but not on CI', async () => {
  const test = (setup: string) => `import { beforeAll, expect, it } from 'bun:test';\n\nbeforeAll(() => ${setup});\nit('adds', () => expect(1 + 1).toBe(2));\n`;
  const { root } = projectWith({ 'quick.test.ts': test('{}'), 'setup.test.ts': test('Bun.sleepSync(300)') });
  const broken = async (maxSeconds: number) => {
    const limited = projectOf({ ...madeUp({}), root }, { packs: [testing({ maxSeconds })] });
    const checks = ['testing/fast-test-run', 'typescript/tests-pass'].map((id) => limited.tenets.find((tenet) => tenet.id === id)?.check);
    return Promise.all(checks.flatMap((one) => one ?? []).map(async ({ finds }) => finds(limited.repo)));
  };
  const { CI } = process.env;
  try {
    process.env.CI = '';
    expect(await broken(0.1)).toMatchObject([[{ says: expect.stringMatching(/may take 0\.1s[^]*setup\.test\.ts[^]*quick\.test\.ts/) }], []]);
    expect(await broken(60)).toEqual([[], []]);
    process.env.CI = 'true';
    expect(await broken(0.1)).toEqual([[], []]);
  } finally {
    if (CI === undefined) {
      delete process.env.CI;
    } else {
      process.env.CI = CI;
    }
  }
});
