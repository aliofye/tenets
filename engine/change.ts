import { spawnSync } from 'node:child_process';
import { lstatSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { NOT_INSTALLED } from './repo';
import type { Span } from './types';

/** What someone changed and has not pushed to the main branch, committed or not. */
export interface Change {
  /** The commit it starts from. */
  base: string;
  /** The lines added to and taken out of each file. */
  lines: Record<string, string[]>;
  /** Where the added lines are now. */
  spans: Span[];
}

const git = (root: string, ...args: string[]): string | null => {
  const { status, stdout } = spawnSync('git', ['-c', 'core.quotepath=off', ...args], { cwd: root, encoding: 'utf8', maxBuffer: 2 ** 28 });
  return status === 0 ? stdout : null;
};

/** What the main branch may be called, the pushed one first. */
const MAIN = ['origin/HEAD', 'origin/main', 'origin/master', 'origin/develop', '@{upstream}', 'main', 'master'];

/** Where the work here left the main branch, or the last commit when there is no telling which that is. Null without a commit, or without the history. */
export const baseOf = (root: string): string | null => {
  const main = MAIN.find((name) => git(root, 'rev-parse', '--verify', '-q', name) !== null);
  return git(root, ...(main === undefined ? ['rev-parse', '--verify', '-q', 'HEAD'] : ['merge-base', 'HEAD', main]))?.trim() ?? null;
};

/** The changed lines of each file in what `git diff --unified=0` prints. */
export const linesIn = (diff: string): Record<string, string[]> =>
  Object.fromEntries(
    diff
      .split(/^diff --git /m)
      .slice(1)
      .flatMap((part) => {
        const [head = '', ...hunks] = part.split(/^@@.*$/m);
        // A file that is gone has its name only on the side it was taken from.
        const name = /^\+\+\+ b\/(?<now>.*?)\t?$/m.exec(head)?.groups?.now ?? /^--- a\/(?<before>.*?)\t?$/m.exec(head)?.groups?.before;
        const changed = hunks.flatMap((hunk) => hunk.split('\n').filter((line) => /^[+-]/.test(line)));
        return name === undefined ? [] : [[name, changed.map((line) => line.slice(1))]];
      }),
  );

/** Where the added lines are, in what `git diff --unified=0` prints. */
const spansIn = (diff: string): Span[] =>
  diff.split(/^diff --git /m).flatMap((part) => {
    const file = /^\+\+\+ b\/(?<file>.*?)\t?$/m.exec(part)?.groups?.file;
    if (file === undefined) {
      return [];
    }
    return [...part.matchAll(/^@@ -\S+ \+(?<from>\d+)(?:,(?<count>\d+))? @@/gm)].flatMap(([, from, count = '1']) =>
      Number(count) > 0 ? [{ file, from: Number(from), to: Number(from) + Number(count) - 1 }] : [],
    );
  });

/** More than anyone wrote by hand. */
const LARGEST = 2 ** 20;

/** Whether it is a file with a text to read: no link, no folder with a repo of its own, and nothing huge. */
const isReadable = (path: string): boolean => {
  const found = lstatSync(path, { throwIfNoEntry: false });
  return found?.isFile() === true && found.size <= LARGEST;
};

/** The change in a repo since a commit, or since it left the main branch. Null when git cannot say what it starts from, as in a clone without its history. */
export const changeOf = (root: string, since?: string): Change | null => {
  const base = since === undefined ? baseOf(root) : (git(root, 'rev-parse', '--verify', '-q', `${since}^{commit}`)?.trim() ?? null);
  const diff =
    base === null
      ? null
      : git(root, 'diff', '--relative', '--unified=0', '--no-color', '--no-ext-diff', '--no-renames', '--src-prefix=a/', '--dst-prefix=b/', base);
  if (base === null || diff === null) {
    return null;
  }
  const added = (git(root, 'ls-files', '-z', '-o', '--exclude-standard', ...NOT_INSTALLED) ?? '')
    .split('\0')
    .filter((file) => file !== '' && isReadable(join(root, file)));
  const whole = added.map((file) => [file, readFileSync(join(root, file), 'utf8').split('\n')] as const);
  const spans = [...spansIn(diff), ...whole.map(([file, { length }]) => ({ file, from: 1, to: length }))];
  return { base, lines: { ...linesIn(diff), ...Object.fromEntries(whole) }, spans };
};
