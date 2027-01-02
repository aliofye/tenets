import { basename, dirname, join } from 'node:path';
import { fileIn } from '../engine/paths';
import { isCode } from '../engine/repo';
import type { Check, FilePattern } from '../engine/types';

const CASES = {
  PascalCase: /^[A-Z][a-zA-Z0-9]*$/,
  camelCase: /^[a-z][a-zA-Z0-9]*$/,
  'kebab-case': /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
  snake_case: /^[a-z0-9]+(?:_[a-z0-9]+)*$/,
};
export type Case = keyof typeof CASES;

/** A file's name before its first dot: `runStore` for `runStore.test.ts`. */
const stemOf = (file: string): string => basename(file).split('.')[0] ?? '';

/** Files are named in the case of the first pattern that matches them. What a tool or framework wrote keeps its name. */
export const filenameCase = (cases: Record<FilePattern, Case>): Check => ({
  finds: (repo) => {
    const rules = Object.entries(cases).map(([pattern, wanted]) => ({ isIn: fileIn(repo.where([pattern])), wanted }));
    return repo.files
      .filter((file) => !repo.isIgnored(file) && !basename(file).startsWith('.') && !/\.d\.[cm]?ts$/.test(file))
      .flatMap((file) => {
        const wanted = rules.find(({ isIn }) => isIn(file))?.wanted;
        return wanted === undefined || CASES[wanted].test(stemOf(file)) ? [] : [{ file, says: `the name should be ${wanted}` }];
      });
  },
});

const TEST = /\.(?:test|spec)(\.[cm]?[jt]sx?)$/;

const subjectOf = (test: string): string => join(dirname(test), basename(test).replace(TEST, '$1'));

/** A test sits beside the one file it tests, and is named after it: `price.test.ts` for `price.ts`. */
export const colocatedTests = (): Check => ({
  finds: ({ files }) => {
    const present = new Set(files);
    return files
      .filter((file) => isCode(file) && TEST.test(file) && !present.has(subjectOf(file)))
      .map((file) => ({ file, says: `there is no ${subjectOf(file)}` }));
  },
});
