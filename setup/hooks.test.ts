import { afterAll, expect, it, spyOn } from 'bun:test';
import { spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import type { Files } from '../engine/types';
import { addHooks, refreshHooks, removeHooks } from './hooks';

const home = mkdtempSync(join(tmpdir(), 'tenets-hooks-'));
afterAll(() => {
  rmSync(home, { recursive: true, force: true });
});

const repoWith = (files: Files) => {
  const root = mkdtempSync(join(home, 'repo-'));
  const git = (...args: string[]) =>
    spawnSync('git', ['-c', 'user.name=Tenets', '-c', 'user.email=tenets@example.com', ...args], { cwd: root, encoding: 'utf8' });
  const write = (file: string, text: string) => {
    mkdirSync(dirname(join(root, file)), { recursive: true });
    writeFileSync(join(root, file), text, { mode: 0o755 });
  };
  git('init', '-q');
  for (const [file, text] of Object.entries(files)) {
    write(file, text);
  }
  return { root, git, write, read: (file: string) => readFileSync(join(root, file), 'utf8'), has: (file: string) => existsSync(join(root, file)) };
};

it('lets a commit through once Tenets is gone, and stops it while Tenets does', () => {
  const { root, git, write } = repoWith({});
  addHooks(root);
  refreshHooks(root);
  const commit = () => git('commit', '--allow-empty', '-m', 'chore: one');
  expect(commit()).toMatchObject({ status: 0, stderr: expect.stringContaining('nothing was checked') });
  write('node_modules/.bin/tenets', '#!/bin/sh\nexit 1\n');
  chmodSync(join(root, 'node_modules/.bin/tenets'), 0o755);
  expect(commit().status).toBe(1);
});

it('comes and goes without a trace', () => {
  const alone = repoWith({});
  addHooks(alone.root);
  refreshHooks(alone.root);
  expect(alone.has('.githooks/pre-push')).toBe(true);
  expect(removeHooks(alone.root)).toEqual([]);
  expect([alone.has('.githooks'), alone.git('config', 'core.hooksPath').stdout]).toEqual([false, '']);

  const husky = repoWith({ '.husky/pre-commit': 'echo theirs' });
  addHooks(husky.root);
  expect(husky.read('.husky/pre-commit')).toMatch(/^echo theirs\n[^]*tenets check --quick/);
  removeHooks(husky.root);
  expect([husky.read('.husky/pre-commit'), husky.has('.husky/pre-push')]).toEqual(['echo theirs', false]);
});

it('brings a hook from an older version up to date, and leaves one that is not its own or was changed', () => {
  const old =
    '#!/bin/sh\n# Runs every check, the tests too, before anything is pushed.\nunset $(git rev-parse --local-env-vars)\nexec node_modules/.bin/tenets check </dev/null\n';
  const { root, read, write } = repoWith({ '.githooks/pre-push': old, '.githooks/pre-commit': '#!/bin/sh\nmake test\n' });
  expect(refreshHooks(root)).toEqual([]);
  const now = read('.githooks/pre-push');
  expect(now).not.toContain('exec');
  expect(now.match(/tenets check/g)).toHaveLength(1);
  expect(addHooks(root)).toEqual(['.githooks/pre-commit']);
  expect(read('.githooks/pre-commit')).toBe('#!/bin/sh\nmake test\n');
  write('.githooks/pre-push', now.replace('tenets check', 'tenets check --quick'));
  expect([refreshHooks(root), removeHooks(root)]).toEqual([['.githooks/pre-push'], ['.githooks/pre-push']]);
  expect(read('.githooks/pre-push')).toContain('check --quick');
});

it('leaves what someone made of an old hook, to the letter', () => {
  const own = ['if [ -z "$SKIP" ]; then\nnode_modules/.bin/tenets check --quick\nfi\n', 'node_modules/.bin/tenets check --quick && npm run e2e\n'];
  for (const text of own.map((lines) => `#!/bin/sh\n${lines}`)) {
    const { root, read } = repoWith({ '.githooks/pre-commit': text });
    refreshHooks(root);
    removeHooks(root);
    expect(read('.githooks/pre-commit')).toBe(text);
  }
  const { root, read } = repoWith({ '.husky/pre-push': '# Runs e2e\nnode_modules/.bin/tenets check\n' });
  refreshHooks(root);
  removeHooks(root);
  expect(read('.husky/pre-push')).toBe('# Runs e2e\n');
});

it('adds nothing where the project has hooks of its own, whoever put them there', () => {
  const pointed = repoWith({ 'hooks/pre-commit': '#!/bin/sh\n' });
  pointed.git('config', 'core.hooksPath', 'hooks');
  const plain = repoWith({ '.git/hooks/pre-commit': '#!/bin/sh\n' });
  for (const [{ root, git, has }, where, path] of [
    [pointed, 'hooks', 'hooks'],
    [plain, '.git/hooks', ''],
  ] as const) {
    expect(addHooks(root)).toEqual([where]);
    refreshHooks(root);
    expect([has('.githooks'), git('config', 'core.hooksPath').stdout.trim()]).toEqual([false, path]);
  }
});

it('adds nothing to a Husky hook that is no shell script or leaves early, and finds its own once Husky came', () => {
  const files = { '.husky/commit-msg': '#!/usr/bin/env node\nconsole.log(1);\n', '.husky/pre-push': 'npm test\nexit 0\n# done\n' };
  const { root, read } = repoWith(files);
  expect(addHooks(root)).toEqual(['.husky/commit-msg', '.husky/pre-push']);
  for (const [file, text] of Object.entries(files)) {
    expect(read(file)).toBe(text);
  }
  const later = repoWith({});
  addHooks(later.root);
  refreshHooks(later.root);
  later.write('.husky/pre-commit', 'npm test\n');
  removeHooks(later.root);
  expect([later.has('.githooks'), later.git('config', 'core.hooksPath').stdout]).toEqual([false, '']);
});

it('sees hooks of its own from a worktree too, and says when git runs others', () => {
  const { root, git } = repoWith({ '.git/hooks/pre-commit': '#!/bin/sh\n', 'a.ts': '' });
  git('add', '-A');
  git('commit', '-qm', 'one', '--no-verify');
  const tree = `${root}-tree`;
  git('worktree', 'add', '-q', tree);
  expect(addHooks(tree)).toEqual([expect.stringContaining('.git/hooks')]);
  const log = spyOn(console, 'log').mockImplementation(() => undefined);
  try {
    mkdirSync(join(tree, '.githooks'));
    writeFileSync(join(tree, '.githooks/pre-push'), 'node_modules/.bin/tenets check\n');
    refreshHooks(tree);
    expect(log.mock.calls.flat().join(',')).toContain('so nothing checks a commit');
    expect(git('config', 'core.hooksPath').stdout).toBe('');
  } finally {
    log.mockRestore();
  }
});

it('tells of an old line that is no longer where it was, and does not add a second', () => {
  const text = 'echo one\nnode_modules/.bin/tenets check --quick\necho two\n';
  const { root, read } = repoWith({ '.husky/pre-commit': text });
  expect([addHooks(root), refreshHooks(root)]).toEqual([[], ['.husky/pre-commit']]);
  expect(read('.husky/pre-commit')).toBe(text);
});
