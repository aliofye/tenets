import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { editedMigrations } from './migrations';

const root = mkdtempSync(join(tmpdir(), 'migrations-'));
const git = (...args: string[]) => spawnSync('git', ['-c', 'user.name=Tenets', '-c', 'user.email=tenets@example.com', ...args], { cwd: root });
const write = (file: string, text: string) => writeFileSync(join(root, file), text);
const edited = () => editedMigrations(root, ['drizzle']).map((line) => line.split(':')[0]);

it('finds a migration that is out and changed or gone, and lets new ones and the journal be', () => {
  git('init', '-q');
  mkdirSync(join(root, 'drizzle/meta'), { recursive: true });
  for (const file of ['0000_one.sql', '0001_two.sql', 'meta/_journal.json']) write(`drizzle/${file}`, 'first');
  git('add', '-A');
  git('commit', '-qm', 'first');
  write('drizzle/0000_one.sql', 'not out yet, so it may change');
  expect(edited()).toEqual([]);

  git('commit', '-qam', 'second');
  git('update-ref', 'refs/remotes/origin/main', 'HEAD');
  write('drizzle/0002_three.sql', 'new');
  write('drizzle/meta/_journal.json', 'one more');
  expect(edited()).toEqual([]);

  write('drizzle/0000_one.sql', 'changed');
  rmSync(join(root, 'drizzle/0001_two.sql'));
  git('add', '-A');
  git('commit', '-qm', 'third');
  expect(edited()).toEqual(['drizzle/0000_one.sql', 'drizzle/0001_two.sql']);
});
