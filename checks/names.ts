import { basename, dirname, join } from 'node:path';
import { isCode } from '../engine/repo';
import type { Check, FilePattern, Repo } from '../engine/types';
import { lint } from './tools';

/** Each case by the name the linter has for it. */
const CASES = { PascalCase: 'pascalCase', camelCase: 'camelCase', 'kebab-case': 'kebabCase', snake_case: 'snakeCase' };
export type Case = keyof typeof CASES;

const NAMES = 'unicorn/filename-case';

/** Code is named in the case of the first pattern that matches it. What \`isNamed\` says a framework names keeps its name, and so do files of types. */
export const filenameCase = (cases: Record<FilePattern, Case>, isNamed: (repo: Repo) => (file: string) => boolean = () => () => false): Check[] => [
  // The linter goes by the last that matches.
  ...Object.entries(cases)
    .toReversed()
    .map(([pattern, wanted]) => lint({ [NAMES]: ['error', { case: CASES[wanted] }] }, { files: [pattern] })),
  lint({ [NAMES]: 'off' }, { files: ['**/*.d.ts', '**/*.d.mts', '**/*.d.cts'] }),
  lint({ [NAMES]: 'off' }, { files: (repo) => repo.files.filter(isNamed(repo)) }),
];

const TEST = /\.(?:test|spec)(?<ending>\.[cm]?[jt]sx?)$/;

const subjectOf = (test: string): string => join(dirname(test), basename(test).replace(TEST, '$1'));
/** The same without the kind of test in the name: `orders.ts` for `orders.integration.test.ts`. */
const withoutKind = (file: string): string => file.replace(/\.(?:unit|integration|int|e2e|browser|node|bench|type|types)(?=\.[cm]?[jt]sx?$)/, '');
/** Every file a test may be of. It may draw what it tests, so its ending need not be the same: `hooks.test.tsx` for `hooks.ts`. */
const subjectsOf = (test: string): string[] => {
  const names = [subjectOf(test), withoutKind(subjectOf(test))];
  return names.flatMap((file) => (file.endsWith('x') ? [file, file.slice(0, -1)] : [file]));
};

/** What goes through the whole app tests no one file. */
const isWholeApp = (file: string): boolean => /(?:^|\/)e2e\//.test(file);

/** A test sits beside the one file it tests, and is named after it: `price.test.ts` for `price.ts`. */
export const colocatedTests = (): Check => ({
  finds: ({ files }) => {
    const present = new Set(files);
    return files
      .filter((file) => isCode(file) && TEST.test(file) && !isWholeApp(file) && !subjectsOf(file).some((subject) => present.has(subject)))
      .map((file) => ({ file, says: `there is no ${subjectOf(file)}` }));
  },
});
