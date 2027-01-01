import { afterAll, describe, expect, it, setDefaultTimeout } from 'bun:test';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, unlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { projectOf } from '../engine/project';
import { madeUp } from '../engine/repo';
import { rulesOf } from '../engine/ruleList';
import { runTool } from '../engine/runTool';
import type { Files, Job, Pack } from '../engine/types';
import { shadcn, style, testing } from '../packs';

// What holds any tool that does one of these jobs, today's or the next. What a linter has to find is in the packs' examples.
const PACKAGE = join(import.meta.dirname, '..');
const HOME = mkdtempSync(join(tmpdir(), 'tenets-tools-'));
setDefaultTimeout(60_000);
afterAll(() => rmSync(HOME, { recursive: true, force: true }));

/** A project that holds these files, with every tool set up as `tenets add` would, without installing a thing. */
const projectWith = (files: Files, more: Pack[] = []) => {
  const root = realpathSync(mkdtempSync(join(HOME, 'project-')));
  mkdirSync(join(root, 'node_modules/@aliofye'), { recursive: true });
  symlinkSync(PACKAGE, join(root, 'node_modules/@aliofye/tenets'));
  for (const name of ['@types', '.bin']) symlinkSync(join(PACKAGE, 'node_modules', name), join(root, 'node_modules', name));
  const all = { '.gitignore': 'node_modules\n', 'package.json': '{ "name": "samples", "type": "module" }\n', ...files };
  for (const [name, text] of Object.entries(all)) {
    mkdirSync(dirname(join(root, name)), { recursive: true });
    writeFileSync(join(root, name), text);
  }
  const project = projectOf({ ...madeUp(all), root }, { packs: [style(), ...more] });
  for (const { configure } of project.tools) configure?.(project);
  return { root, project, ask: (job: Job) => project.repo.ask(job) };
};

describe.concurrent('the tool for', () => {
  it('formatting names a file that is not laid out as the rest, and lays it out', async () => {
    const { root, project, ask } = projectWith({ 'messy.ts': "  export const file = 'one'" });
    expect((await ask('format')).map(({ file }) => file)).toContain('messy.ts');
    await Promise.all(project.tools.flatMap(({ fix }) => (fix ? [runTool(fix(project), root)] : [])));
    expect(readFileSync(join(root, 'messy.ts'), 'utf8')).toMatch(/^export const file = .one.;\n$/);
  });

  it('unused code names a file, an export and a package', async () => {
    const { ask } = projectWith({
      'package.json': '{ "name": "samples", "type": "module", "main": "main.ts", "dependencies": { "left": "1.0.0" } }\n',
      'main.ts': "import { used } from './parts';\n\nconsole.log(used);\n",
      'parts.ts': 'export const used = 1;\nexport const spare = 2;\n',
      'orphan.ts': 'export const orphan = 1;\n',
    });
    expect((await ask('unused')).map(({ file = '', says }) => `${file}: ${says}`).toSorted()).toEqual([
      'orphan.ts: nothing uses this file',
      'package.json: nothing uses the package left',
      'parts.ts: nothing else uses spare',
    ]);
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
    expect((await ask('format')).map(({ file }) => file)).not.toContain('tenets.baseline.json');
  });

  it('linting names every rule that is on, and what turned it on', async () => {
    const { project } = projectWith({ 'bunfig.toml': '[lint.rules]\nno-debugger = "off"\nno-alert = "error"\n' });
    const on = new Map((await rulesOf(project)).map(({ name, from }) => [name, from]));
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
    const git = (...args: string[]) => runTool(['git', '-c', 'user.name=t', '-c', 'user.email=t@example.com', ...args], root);
    const commits = { ...project, onlyAffected: true };
    const said = async () => (await project.tools.find(({ job }) => job === 'test')?.finds(commits))?.map(({ says }) => says).join('\n');
    await git('init', '-q');
    // Before the first commit there is nothing to compare with, so all of them run.
    const all = await said();
    for (const file of ['one.test.ts', 'two.test.ts']) expect(all).toContain(file);
    await git('add', '.');
    await git('commit', '-qm', 'one');
    expect(await said()).toBe('');
    writeFileSync(join(root, 'two.ts'), 'export const two = 3;\n');
    expect(await said()).toContain('two.test.ts');
    expect(await said()).not.toContain('one.test.ts');
  });

  it('types says where one is wrong, by strict settings it gave the project', async () => {
    const { root, ask } = projectWith({ 'tsconfig.json': '{\n  // Theirs\n  "include": ["*.ts"]\n}\n', 'one.ts': "export const one: number = 'one';\n" });
    expect(readFileSync(join(root, 'tsconfig.json'), 'utf8')).toMatch(/noUncheckedIndexedAccess[^]*Theirs/);
    expect(await ask('types')).toMatchObject([{ file: 'one.ts', line: 1 }]);
  });

  it('linting leaves out what a missing type brings with it, and comments for a linter of the project itself', async () => {
    const files = {
      'one.ts': "import { gone } from './gone';\n\nexport const size = gone.list.length;\n",
      'two.ts': '// eslint-disable-next-line their/rule -- theirs\nexport const two = 2;\n',
    };
    const besides = projectWith({ ...files, 'package.json': '{ "name": "samples", "type": "module", "devDependencies": { "eslint": "9.0.0" } }\n' });
    expect(await besides.ask('lint')).toEqual([]);
    expect((await projectWith(files).ask('lint')).map(({ file }) => file)).toEqual(['two.ts']);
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

  it('a job keeps to the settings file a project has', () => {
    const { root } = projectWith({ '.prettierrc.json': '{ "singleQuote": false }\n' });
    expect(existsSync(join(root, 'bunfig.toml'))).toBe(false);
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
    process.env['CI'] = '';
    expect(await broken(0.1)).toMatchObject([[{ says: expect.stringMatching(/may take 0\.1s[^]*setup\.test\.ts[^]*quick\.test\.ts/) }], []]);
    expect(await broken(60)).toEqual([[], []]);
    process.env['CI'] = 'true';
    expect(await broken(0.1)).toEqual([[], []]);
  } finally {
    if (CI === undefined) delete process.env['CI'];
    else process.env['CI'] = CI;
  }
});
