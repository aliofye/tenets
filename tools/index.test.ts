import { afterAll, describe, expect, it, setDefaultTimeout } from 'bun:test';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { projectOf } from '../engine/project';
import { madeUp } from '../engine/repo';
import { rulesOf } from '../engine/ruleList';
import { runTool } from '../engine/runTool';
import type { Files, Job } from '../engine/types';
import { style } from '../packs';

// What holds any tool that does one of these jobs, today's or the next. What a linter has to find is in the packs' examples.
const PACKAGE = join(import.meta.dirname, '..');
const HOME = mkdtempSync(join(tmpdir(), 'tenets-tools-'));
setDefaultTimeout(60_000);
afterAll(() => rmSync(HOME, { recursive: true, force: true }));

/** A project that holds these files, with every tool set up as `tenets add` would, without installing a thing. */
const projectWith = (files: Files) => {
  const root = realpathSync(mkdtempSync(join(HOME, 'project-')));
  mkdirSync(join(root, 'node_modules/@aliofye'), { recursive: true });
  symlinkSync(PACKAGE, join(root, 'node_modules/@aliofye/tenets'));
  for (const name of ['@types', '.bin']) symlinkSync(join(PACKAGE, 'node_modules', name), join(root, 'node_modules', name));
  const all = { '.gitignore': 'node_modules\n', 'package.json': '{ "name": "samples", "type": "module" }\n', ...files };
  for (const [name, text] of Object.entries(all)) {
    mkdirSync(dirname(join(root, name)), { recursive: true });
    writeFileSync(join(root, name), text);
  }
  const project = projectOf({ ...madeUp(all), root }, { packs: [style()] });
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
    const testing = (result: number) => ({ 'sum.test.ts': `import { expect, it } from 'bun:test';\n\nit('adds', () => expect(1 + 1).toBe(${result}));\n` });
    expect(await projectWith({}).ask('test')).toEqual([]);
    expect(await projectWith(testing(2)).ask('test')).toEqual([]);
    expect(await projectWith(testing(3)).ask('test')).toHaveLength(1);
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

  it('a job keeps to the settings file a project has', () => {
    const { root } = projectWith({ '.prettierrc.json': '{ "singleQuote": false }\n' });
    expect(existsSync(join(root, 'bunfig.toml'))).toBe(false);
  });
});
