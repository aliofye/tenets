import { spawnSync } from 'node:child_process';
import type { Finding } from '../../engine/types';

const git = (root: string, ...args: string[]): string => spawnSync('git', args, { cwd: root, encoding: 'utf8' }).stdout.trim();

/**
 * The migrations in `folders` that differ from the ones already pushed to the main branch, or are gone from them. Drizzle
 * adds each new one to its journal, so that file changes. No database runs a snapshot: drizzle-kit compares the schema with
 * the newest, so an older one may go. A project that has pushed nothing has none out.
 */
export const editedMigrations = (root: string, folders: string[]): Finding[] => {
  const main = git(root, 'rev-parse', '--verify', '-q', 'origin/HEAD') || git(root, 'rev-parse', '--verify', '-q', 'origin/main');
  if (!main || folders.length === 0) return [];
  const out = git(root, 'merge-base', 'HEAD', main);
  return git(root, 'diff', '--name-only', '--no-renames', '--diff-filter=MD', out, '--', ...folders)
    .split('\n')
    .filter((file) => file && !file.endsWith('/_journal.json') && !file.endsWith('/snapshot.json'))
    .map((file) => ({ file, says: 'databases have run it already' }));
};
