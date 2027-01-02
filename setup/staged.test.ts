import { afterAll, expect, it } from 'bun:test';
import { spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative } from 'node:path';
import type { Files } from '../engine/types';

const PACKAGE = join(import.meta.dirname, '..');
const HOME = realpathSync(mkdtempSync(join(tmpdir(), 'tenets-staged-')));
afterAll(() => {
  rmSync(HOME, { recursive: true, force: true });
});

/** Stops at the word BAD in any file, and at a package or a setting that is not there. */
const CONFIG = `import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { defineTenets } from '@aliofye/tenets';

const finds = async ({ root, files, read }) => [
  ...files.filter((file) => file.endsWith('.txt') && read(file)?.includes('BAD')).map((file) => ({ file, says: 'is bad' })),
  ...['node_modules/left/index.js', '.env', 'packages/one/dist/built.js'].filter((file) => !existsSync(join(root, file))).map((file) => ({ file, says: 'is missing' })),
  ...(read('packages/one/name.txt') === read('node_modules/@own/one/name.txt') ? [] : [{ says: 'the package is another one' }]),
];
export default defineTenets({ packs: [], tools: { lint: false, format: false, unused: false, types: false }, tenets: [{ id: 'own/good', says: 'x', why: 'x', check: { finds } }] });
`;

const FILES = {
  '.gitignore': 'node_modules/\ndist/\n.env\n',
  'package.json': '{ "name": "theirs", "type": "module" }\n',
  'tenets.config.ts': CONFIG,
  'one.txt': 'good\n',
  'packages/one/name.txt': 'one\n',
  'packages/one/dist/built.js': '',
  '.env': 'A=1\n',
  'node_modules/left/index.js': '',
  '.githooks/pre-commit': '#!/bin/sh\nnode_modules/.bin/tenets check --quick\n',
};

const repoWith = () => {
  const root = mkdtempSync(join(HOME, 'repo-'));
  const write = (files: Files) => {
    for (const [name, text] of Object.entries(files)) {
      mkdirSync(dirname(join(root, name)), { recursive: true });
      writeFileSync(join(root, name), text);
    }
  };
  write(FILES);
  chmodSync(join(root, '.githooks/pre-commit'), 0o755);
  for (const folder of ['@aliofye', '@own', '.bin']) {
    mkdirSync(join(root, 'node_modules', folder));
  }
  symlinkSync(PACKAGE, join(root, 'node_modules/@aliofye/tenets'));
  symlinkSync(join(PACKAGE, 'cli.ts'), join(root, 'node_modules/.bin/tenets'));
  symlinkSync('../../packages/one', join(root, 'node_modules/@own/one'));
  const temp = join(root, '.git/temp');
  const git = (...args: string[]) => {
    const { status, stdout, stderr } = spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', ...args], {
      cwd: root,
      encoding: 'utf8',
      env: { ...process.env, TMPDIR: temp },
    });
    return { status, said: stdout + stderr };
  };
  git('init', '-q');
  git('config', 'core.hooksPath', '.githooks');
  mkdirSync(temp);
  return {
    root,
    git,
    write,
    left: () => [...readdirSync(temp), ...(existsSync(join(root, '.git/worktrees')) ? readdirSync(join(root, '.git/worktrees')) : [])],
  };
};

it('a commit is held to what is in it, and not to what is on disk', () => {
  const { root, git, write, left } = repoWith();
  write({ 'one.txt': 'BAD\n' });
  git('add', '.');
  write({ 'one.txt': 'good\n' });
  // The first one too, which has no commit before it.
  const first = git('commit', '-qm', 'one');
  expect(first).toMatchObject({ status: 1, said: expect.stringContaining('one.txt  is bad') });
  git('add', '.');
  expect(git('commit', '-qm', 'one')).toMatchObject({ status: 0 });

  write({ 'one.txt': 'BAD\n' });
  git('add', 'one.txt');
  write({ 'one.txt': 'good, and more\n' });
  expect(git('commit', '-qm', 'two')).toMatchObject({ status: 1, said: expect.stringContaining('one.txt  is bad') });
  // All that was there is as it was: what is staged, what is on disk, and the packages.
  expect(git('diff', '--cached').said).toContain('+BAD');
  expect(readFileSync(join(root, 'one.txt'), 'utf8')).toBe('good, and more\n');
  expect(existsSync(join(root, 'node_modules/left/index.js')) && existsSync(join(root, 'packages/one/dist/built.js'))).toBe(true);
  expect(left()).toEqual([]);
}, 30_000);

it('a commit is not stopped by what is not in it', () => {
  const { git, write, left } = repoWith();
  git('add', '.');
  expect(git('commit', '-qm', 'one')).toMatchObject({ status: 0 });
  write({ 'one.txt': 'better\n', 'packages/one/name.txt': 'two\n' });
  git('add', '.');
  write({ 'one.txt': 'BAD for now\n', 'new.txt': 'BAD and not added\n', 'packages/one/name.txt': 'three\n' });
  expect(git('commit', '-qm', 'two')).toMatchObject({ status: 0 });
  // Git makes another list of what goes in when it is given files.
  write({ 'two.txt': 'BAD\n', 'one.txt': 'good\n' });
  git('add', 'two.txt');
  expect(git('commit', '-qm', 'three', 'one.txt')).toMatchObject({ status: 0 });
  expect(git('commit', '-qam', 'four')).toMatchObject({ status: 1 });
  expect(left()).toEqual([]);
}, 30_000);

it('a check someone runs by hand looks at the disk', () => {
  const { root, git, write } = repoWith();
  git('add', '.');
  write({ 'one.txt': 'BAD\n' });
  const { status, stdout } = spawnSync('bun', [join(PACKAGE, 'cli.ts'), 'check', '--quick'], { cwd: root, encoding: 'utf8' });
  expect({ status, stdout }).toMatchObject({ status: 1, stdout: expect.stringContaining('one.txt  is bad') });
}, 30_000);

it('what git ignores and imports the code stands beside the code of the copy', () => {
  const { root, git, write, left } = repoWith();
  const config = `import { defineTenets } from '@aliofye/tenets';
const finds = async ({ root }) => ((await import(root + '/src/catches.ts')).isOne ? [] : [{ says: 'the class is another one' }]);
export default defineTenets({ packs: [], tools: { lint: false, format: false, unused: false, types: false }, tenets: [{ id: 'own/good', says: 'x', why: 'x', check: { finds } }] });
`;
  write({
    '.gitignore': `${FILES['.gitignore']}generated/\n`,
    'tenets.config.ts': config,
    'src/errors.ts': 'export class NotFound extends Error {}\n',
    'src/generated/client.ts': "import { NotFound } from '../errors';\nexport const made = new NotFound();\n",
    'src/catches.ts': "import { NotFound } from './errors';\nimport { made } from './generated/client';\nexport const isOne = made instanceof NotFound;\n",
  });
  git('add', '.');
  write({ 'notes.md': '' });
  expect(git('commit', '-qm', 'one')).toMatchObject({ status: 0 });
  expect(existsSync(join(root, 'src/generated/client.ts'))).toBe(true);
  expect(left()).toEqual([]);
}, 30_000);

it('a commit is checked where packages are not ignored, before the config is added, and with only some folders on disk', () => {
  const { root, git, write, left } = repoWith();
  write({ '.gitignore': 'dist/\n.env\n' });
  git('add', '.gitignore', 'one.txt');
  expect(git('commit', '-qm', 'no config yet')).toMatchObject({ status: 0 });
  git('add', '.gitignore', 'package.json', 'tenets.config.ts', 'packages', '.githooks', 'one.txt');
  write({ 'notes.md': '' });
  expect(git('commit', '-qm', 'packages not ignored')).toMatchObject({ status: 0 });

  write({ 'other/two.txt': 'BAD\n' });
  git('add', 'other');
  git('commit', '-qm', 'let past', '--no-verify');
  git('sparse-checkout', 'set', 'packages', '.githooks');
  expect(existsSync(join(root, 'other'))).toBe(false);
  write({ 'packages/one/more.txt': 'good\n' });
  git('add', 'packages');
  expect(git('commit', '-qm', 'some folders')).toMatchObject({ status: 0 });
  expect(left()).toEqual([]);
}, 30_000);

it('a link that leads out of the project still does, and one that leads nowhere stops nothing', () => {
  const { root, git, write, left } = repoWith();
  const outside = mkdtempSync(join(HOME, 'outside-'));
  writeFileSync(join(outside, 'there.txt'), 'there\n');
  symlinkSync(relative(root, outside), join(root, 'out'));
  const sees = "['out/there.txt', 'node_modules/left/index.js'";
  write({ 'tenets.config.ts': CONFIG.replace("['node_modules/left/index.js'", sees), 'packages/old/node_modules/left/index.js': '' });
  symlinkSync('gone', join(root, 'packages/old/node_modules/gone'));
  mkdirSync(join(root, 'left/over/node_modules'), { recursive: true });
  symlinkSync('gone', join(root, 'left/over/node_modules/gone'));
  git('add', '.');
  write({ 'one.txt': 'BAD for now\n' });
  const { status, said } = git('commit', '-qm', 'one');
  expect({ status, said }).toMatchObject({ status: 0, said: expect.not.stringContaining('could not be set apart') });
  expect(readdirSync(join(root, 'left/over/node_modules'))).toEqual(['gone']);
  expect(left()).toEqual([]);
}, 30_000);

it('a project in a folder of a larger repo is checked there', () => {
  const { root, git, write, left } = repoWith();
  write({
    'app/package.json': '{ "type": "module" }\n',
    'app/one.txt': 'BAD\n',
    '.githooks/pre-commit': '#!/bin/sh\ncd app && ../node_modules/.bin/tenets check --quick\n',
  });
  write({ 'app/tenets.config.ts': CONFIG.replace(/\['node_modules[^\]]*\]/, '[]').replace(/read\('packages[^?]*\?/, 'true ?') });
  git('add', '.');
  write({ 'app/one.txt': 'good\n' });
  expect(git('commit', '-qm', 'one')).toMatchObject({ status: 1, said: expect.stringContaining('one.txt  is bad') });
  git('add', '.');
  write({ 'app/one.txt': 'BAD for now\n' });
  expect(git('commit', '-qm', 'one')).toMatchObject({ status: 0 });
  expect(existsSync(join(root, 'app/one.txt'))).toBe(true);
  expect(left()).toEqual([]);
}, 30_000);
