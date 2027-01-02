import { basename, dirname, join } from 'node:path';
import { fileIn } from '../engine/paths';
import { isCode } from '../engine/repo';
import type { Check, FilePattern, Repo } from '../engine/types';

const CASES = {
  PascalCase: /^[A-Z][a-zA-Z0-9]*$/,
  camelCase: /^[a-z][a-zA-Z0-9]*$/,
  'kebab-case': /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
  snake_case: /^[a-z0-9]+(?:_[a-z0-9]+)*$/,
};
export type Case = keyof typeof CASES;

/** A file's name before its first dot: `runStore` for `runStore.test.ts`. */
const stemOf = (file: string): string => basename(file).split('.')[0] ?? '';

/** Files are named in the case of the first pattern that matches them. What a tool wrote keeps its name, and so does what `isNamed` says a framework names. */
export const filenameCase = (cases: Record<FilePattern, Case>, isNamed: (repo: Repo) => (file: string) => boolean = () => () => false): Check => ({
  finds: (repo) => {
    const isFixed = isNamed(repo);
    const rules = Object.entries(cases).map(([pattern, wanted]) => ({ isIn: fileIn(repo.where([pattern])), wanted }));
    return repo.files
      .filter((file) => !repo.isIgnored(file) && !basename(file).startsWith('.') && !/\.d\.[cm]?ts$/.test(file) && !isFixed(file))
      .flatMap((file) => {
        const wanted = rules.find(({ isIn }) => isIn(file))?.wanted;
        return wanted === undefined || CASES[wanted].test(stemOf(file)) ? [] : [{ file, says: `the name should be ${wanted}` }];
      });
  },
});

const TEST = /\.(?:test|spec)(\.[cm]?[jt]sx?)$/;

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
