import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Finding } from '../../engine/types';

const git = (root: string, ...args: string[]): string => spawnSync('git', args, { cwd: root, encoding: 'utf8' }).stdout.trim();

/** `drizzle/<time>_one/migration.sql` for `drizzle/0000_one.sql`: where `drizzle-kit up` puts it, which changes no word of it. */
const isMovedBy = (root: string, out: string, file: string): boolean => {
  const [, folder = '', name] = /^(?<folder>.*\/)?\d+_(?<name>[^/]+)\.sql$/.exec(file) ?? [];
  if (name === undefined || !existsSync(join(root, folder))) {
    return false;
  }
  const text = git(root, 'show', `${out}:${file}`);
  return readdirSync(join(root, folder), { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && /^\d+_/.test(entry.name) && entry.name.replace(/^\d+_/, '') === name)
    .map((entry) => join(root, folder, entry.name, 'migration.sql'))
    .some((made) => existsSync(made) && readFileSync(made, 'utf8').trim() === text);
};

/**
 * The migrations in `folders` that differ from the ones already pushed to the main branch, or are gone from them. Drizzle
 * adds each new one to its journal, so that file changes. No database runs a snapshot: drizzle-kit compares the schema with
 * the newest, so an older one may go. A project that has pushed nothing has none out.
 */
export const editedMigrations = (root: string, folders: string[]): Finding[] => {
  const main = ['HEAD', 'main', 'master'].map((name) => git(root, 'rev-parse', '--verify', '-q', `origin/${name}`)).find((found) => found !== '');
  if (main === undefined || folders.length === 0) {
    return [];
  }
  const out = git(root, 'merge-base', 'HEAD', main);
  return git(root, 'diff', '--name-only', '--no-renames', '--diff-filter=MD', out, '--', ...folders)
    .split('\n')
    .filter((file) => file !== '' && !file.endsWith('/_journal.json') && !file.endsWith('/snapshot.json') && !/\/meta\/\d+_snapshot\.json$/.test(file))
    .filter((file) => !isMovedBy(root, out, file))
    .map((file) => ({ file, says: 'databases have run it already' }));
};
