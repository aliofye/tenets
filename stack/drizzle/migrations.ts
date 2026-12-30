import { spawnSync } from 'node:child_process';

const git = (root: string, ...args: string[]): string => spawnSync('git', args, { cwd: root, encoding: 'utf8' }).stdout.trim();

/**
 * The migrations in `folders` that differ from the ones already pushed to the main branch, or are gone from them. Drizzle
 * adds each new one to its journal, so that file changes. A project that has pushed nothing has none out.
 */
export const editedMigrations = (root: string, folders: string[]): string[] => {
  const main = git(root, 'rev-parse', '--verify', '-q', 'origin/HEAD') || git(root, 'rev-parse', '--verify', '-q', 'origin/main');
  if (!main || folders.length === 0) return [];
  const out = git(root, 'merge-base', 'HEAD', main);
  return git(root, 'diff', '--name-only', '--no-renames', '--diff-filter=MD', out, '--', ...folders)
    .split('\n')
    .filter((file) => file && !file.endsWith('/_journal.json'))
    .map((file) => `${file}: databases have run it already, so put it back and change the schema in a new migration`);
};
