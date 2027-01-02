import { afterAll, expect, it } from 'bun:test';
import { spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import type { Files } from '../engine/types';

const PACKAGE = join(import.meta.dirname, '..');
const HOME = realpathSync(mkdtempSync(join(tmpdir(), 'tenets-staged-')));
afterAll(() => rmSync(HOME, { recursive: true, force: true }));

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
  for (const folder of ['@aliofye', '@own', '.bin']) mkdirSync(join(root, 'node_modules', folder));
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
