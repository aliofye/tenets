import { spawnSync } from 'node:child_process';
import { baseOf, TESTS } from '../../checks';
import { fileIn } from '../../engine/paths';
import type { Check, Finding } from '../../engine/types';

const isTest = fileIn(TESTS);
const isCode = (file: string): boolean => /\.[cm]?[jt]sx?$/.test(file);

/** A file of tests, not one that helps them. */
const isSuite = (file: string): boolean => /(?:\.(?:test|spec|e2e)|(?:^|\/)__tests__\/.*)\.[cm]?[jt]sx?$/.test(file);
const isWholeApp = (file: string, text: string): boolean =>
  /(?:^|\/)(?:e2e|playwright|cypress)\//.test(file) || /['"](?:@playwright\/test|cypress)['"]/.test(text);

/** Fewer files of small tests than of ones that drive the whole app. */
export const pyramid: Check = {
  finds: ({ files, read, isIgnored }) => {
    const suites = files.filter((file) => isSuite(file) && !isIgnored(file));
    const big = suites.filter((file) => isWholeApp(file, read(file) ?? ''));
    const small = suites.length - big.length;
    return big.length > small ? [{ file: big[0] ?? '', line: 1, says: `${big.length} files drive the whole app, and only ${small} test a part of it` }] : [];
  },
};

interface Commit {
  hash: string;
  subject: string;
  files: string[];
}

const git = (root: string, ...args: string[]): string => spawnSync('git', args, { cwd: root, encoding: 'utf8' }).stdout.trim();

/** Commits that say they fix something, change code, and touch no test. */
export const untestedFixes = (commits: Commit[]): Finding[] =>
  commits
    .filter(({ subject, files }) => /^fix(?:\([^)]*\))?!?:/.test(subject) && files.some((file) => isCode(file) && !isTest(file)) && !files.some(isTest))
    .map(({ hash, subject }) => ({ says: `${hash.slice(0, 9)} "${subject}" changes code, and no test` }));

/** The commits that are not on the main branch yet. */
const commitsIn = (root: string): Commit[] => {
  const base = baseOf(root);
  if (base === null) {
    return [];
  }
  const log = git(root, 'log', '--no-merges', '--name-only', '--format=%x00%H%x09%s', `${base}..HEAD`);
  return log
    .split('\0')
    .filter(Boolean)
    .map((entry) => {
      const [head = '', ...files] = entry.split('\n').filter(Boolean);
      const [hash = '', subject = ''] = head.split('\t');
      return { hash, subject, files };
    });
};

export const regression: Check = { slow: true, finds: ({ root }) => untestedFixes(commitsIn(root)) };

/** What the tests of one file share and can change, when nothing sets it again before each. A helper may keep something for good. */
export const sharedState = (source: string, file: string): number[] =>
  !isSuite(file) || /\b(?:before|after)(?:Each|All)\(/.test(source)
    ? []
    : source.split('\n').flatMap((line, index) => (/^(?:let|var)\s/.test(line) ? [index + 1] : []));
