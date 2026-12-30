/// <reference types="node" />
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';

/**
 * The repo's files under `folders` (all of them when none is named), committed or not, as the repo checks read them. A file
 * deleted but not yet committed is still in git's list, and is left out.
 */
export const repoFiles = (...folders: string[]): string[] =>
  execFileSync('git', ['ls-files', '-co', '--exclude-standard', ...folders], { encoding: 'utf8', stdio: 'pipe' })
    .split('\n')
    .filter((file) => file && existsSync(file));

/** A repo file's text. */
export const readRepoFile = (file: string): string => readFileSync(file, 'utf8');

/** A repo file's text, or null once it is gone. */
export const readIfThere = (file: string): string | null => (existsSync(file) ? readRepoFile(file) : null);
