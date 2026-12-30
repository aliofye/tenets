import { basename, dirname, join } from 'node:path';
import type { NameRules } from '../../../core/types';

/**
 * How code files are named: a `.tsx` file is a component, in PascalCase; a `.ts` or `.js` file is camelCase; and a test
 * is named after the one file it tests, next to it.
 */

const CASES = {
  pascalCase: /^[A-Z][a-zA-Z0-9]*$/,
  camelCase: /^[a-z][a-zA-Z0-9]*$/,
  kebabCase: /^[a-z0-9]+(-[a-z0-9]+)*$/,
};
type Case = keyof typeof CASES;

/** The code files the naming covers. */
const isCode = (file: string): boolean => /\.(ts|tsx|js)$/.test(file);

/** The files the naming covers. */
export const isNamed = (rules: NameRules, file: string): boolean => (isCode(file) || !!rules.alsoNamed?.test(file)) && !rules.free?.test(file);

const isTest = (file: string) => /\.test\.tsx?$/.test(file);

/** The case a file's name must be in. */
export const caseFor = (rules: NameRules, file: string): Case => {
  if (rules.kebabCase?.test(file)) return 'kebabCase';
  return file.endsWith('.tsx') ? 'pascalCase' : 'camelCase';
};

/** A file's name before its first dot: `runStore` for `runStore.test.ts`, `viteEnv` for `viteEnv.d.ts`. */
const stemOf = (file: string): string => basename(file).split('.')[0] ?? '';

/** Files whose name is not in the case their kind takes. */
export const wrongCase = (rules: NameRules, files: string[]): string[] =>
  files
    .filter((file) => isNamed(rules, file))
    .flatMap((file) => {
      const wanted = caseFor(rules, file);
      return CASES[wanted].test(stemOf(file)) ? [] : [`${file}: the name should be ${wanted}`];
    });

/** The file a test is named after: `X.test.ts` tests `X.ts`, and `X.test.tsx` tests `X.tsx`, in the same folder. */
export const subjectOf = (test: string): string => join(dirname(test), basename(test).replace(/\.test\.(tsx?)$/, '.$1'));

/** Tests with no file of the same name next to them. */
export const testsWithoutSubject = (files: string[]): string[] => {
  const present = new Set(files);
  return files.filter((file) => isTest(file) && !present.has(subjectOf(file))).map((file) => `${file}: no ${subjectOf(file)} next to it`);
};
