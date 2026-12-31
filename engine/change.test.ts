import { afterAll, expect, it } from 'bun:test';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { changeOf, linesIn } from './change';

const root = realpathSync(mkdtempSync(join(tmpdir(), 'tenets-change-')));
const git = (...args: string[]) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', ...args], { cwd: root, stdio: 'pipe' });
const write = (file: string, text: string) => writeFileSync(join(root, file), text);

afterAll(() => rmSync(root, { recursive: true, force: true }));

it('sees what is not on the main branch yet: committed, changed and new', () => {
  git('init', '-q');
  write('one.ts', 'one\n');
  write('two.ts', 'two\n');
  git('add', '.');
  git('commit', '-qm', 'one');
  git('update-ref', 'refs/remotes/origin/main', 'HEAD');
  expect(changeOf(root)?.lines).toEqual({});
  write('one.ts', 'one\nmore\n');
  git('commit', '-qam', 'two');
  write('two.ts', 'other\n');
  write('three.ts', 'three');
  expect(changeOf(root)?.lines).toEqual({ 'one.ts': ['more'], 'two.ts': ['two', 'other'], 'three.ts': ['three'] });
});

it('names a file that is gone, and does not take a line of dashes for a name', () => {
  const diff = 'diff --git a/old.sql b/old.sql\n--- a/old.sql\n+++ /dev/null\n@@ -1,2 +0,0 @@\n--- a comment\n-select 1;\n';
  expect(linesIn(diff)).toEqual({ 'old.sql': ['-- a comment', 'select 1;'] });
});

/** A repo of its own, with one commit. */
const repoAt = (name: string) => {
  const folder = join(root, name);
  mkdirSync(join(folder, 'apps/shop'), { recursive: true });
  const own = (...args: string[]) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', ...args], { cwd: folder, stdio: 'pipe' });
  own('init', '-q', '-b', 'main');
  writeFileSync(join(folder, 'apps/shop/a.ts'), 'a\n');
  own('add', '.');
  own('commit', '-qm', 'one');
  return { folder, own };
};

it('names files from the folder of the project, when that is a part of a repo', () => {
  const { folder } = repoAt('mono');
  writeFileSync(join(folder, 'apps/shop/a.ts'), 'b\n');
  writeFileSync(join(folder, 'other.ts'), 'other');
  expect(changeOf(join(folder, 'apps/shop'))?.lines).toEqual({ 'a.ts': ['a', 'b'] });
});

it('reads no link to a folder, and none of a repo within the repo', () => {
  const { folder } = repoAt('links');
  symlinkSync('apps', join(folder, 'skills'));
  execFileSync('git', ['init', '-q', join(folder, 'within')], { stdio: 'pipe' });
  expect(changeOf(folder)?.lines).toEqual({});
});

it('sees what a branch committed where nothing was ever pushed', () => {
  const { folder, own } = repoAt('local');
  own('switch', '-qc', 'feature');
  writeFileSync(join(folder, 'é.ts'), 'new\n');
  own('add', '.');
  own('commit', '-qm', 'two');
  expect(changeOf(folder)?.lines).toEqual({ 'é.ts': ['new'] });
});
