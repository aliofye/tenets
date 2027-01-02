import { afterAll, expect, it } from 'bun:test';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { editedMigrations } from './migrations';

const roots: string[] = [];
afterAll(() => {
  for (const root of roots) {
    rmSync(root, { recursive: true, force: true });
  }
});

/** A repo of its own, with what a test does to it and what is then found. */
const repo = () => {
  const root = mkdtempSync(join(tmpdir(), 'migrations-'));
  roots.push(root);
  const git = (...args: string[]) => spawnSync('git', ['-c', 'user.name=Tenets', '-c', 'user.email=tenets@example.com', ...args], { cwd: root });
  git('init', '-q');
  return {
    git,
    write: (file: string, text: string) => {
      mkdirSync(dirname(join(root, file)), { recursive: true });
      writeFileSync(join(root, file), text);
    },
    remove: (file: string) => {
      rmSync(join(root, file));
    },
    commit: (message: string) => {
      git('add', '-A');
      git('commit', '-qm', message);
    },
    push: () => git('update-ref', 'refs/remotes/origin/main', 'HEAD'),
    edited: () => editedMigrations(root, ['drizzle']).map((line) => line.file),
  };
};

it('finds a migration that is out and changed or gone, and lets new ones and the journal be', () => {
  const { write, remove, commit, push, edited } = repo();
  for (const file of ['0000_one.sql', '0001_two.sql', 'meta/_journal.json']) {
    write(`drizzle/${file}`, 'first');
  }
  commit('first');
  write('drizzle/0000_one.sql', 'not out yet, so it may change');
  expect(edited()).toEqual([]);

  commit('second');
  push();
  write('drizzle/0002_three.sql', 'new');
  write('drizzle/meta/_journal.json', 'one more');
  expect(edited()).toEqual([]);

  write('drizzle/0000_one.sql', 'changed');
  remove('drizzle/0001_two.sql');
  commit('third');
  expect(edited()).toEqual(['drizzle/0000_one.sql', 'drizzle/0001_two.sql']);
});

it('lets `drizzle-kit up` move a migration to a folder of its own, and no other move', () => {
  const { write, remove, commit, push, edited } = repo();
  for (const file of ['0000_one.sql', '0001_two.sql', '0002_three.sql']) {
    write(`drizzle/${file}`, `create ${file}`);
  }
  commit('first');
  push();
  for (const file of ['0000_one.sql', '0001_two.sql', '0002_three.sql']) {
    remove(`drizzle/${file}`);
  }
  write('drizzle/20260101120000_one/migration.sql', 'create 0000_one.sql');
  write('drizzle/20260101120001_two/migration.sql', 'changed on the way');
  write('drizzle/0002_renamed.sql', 'create 0002_three.sql');
  expect(edited()).toEqual(['drizzle/0001_two.sql', 'drizzle/0002_three.sql']);
});

/** As drizzle-kit 1.0 writes them: a folder for each migration, with its snapshot beside it. Two are out. */
const withSnapshots = () => {
  const made = repo();
  const migrate = (name: string) => {
    for (const file of ['migration.sql', 'snapshot.json']) {
      made.write(`drizzle/${name}/${file}`, name);
    }
  };
  migrate('1_one');
  migrate('2_two');
  made.commit('first');
  made.push();
  return { ...made, migrate };
};

it('lets an older snapshot go when a new migration comes', () => {
  const { migrate, remove, git, edited } = withSnapshots();
  migrate('3_three');
  remove('drizzle/1_one/snapshot.json');
  git('add', '-A');
  expect(edited()).toEqual([]);
});

it('finds a migration.sql that is out and changed', () => {
  const { write, edited } = withSnapshots();
  write('drizzle/1_one/migration.sql', 'changed');
  expect(edited()).toEqual(['drizzle/1_one/migration.sql']);
});

it('finds a migration.sql that is out and gone', () => {
  const { remove, edited } = withSnapshots();
  remove('drizzle/2_two/migration.sql');
  expect(edited()).toEqual(['drizzle/2_two/migration.sql']);
});
