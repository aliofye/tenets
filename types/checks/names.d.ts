import type { Check, FilePattern, Repo } from '../engine/types.js';
/** Each case by the name the linter has for it. */
declare const CASES: {
    PascalCase: string;
    camelCase: string;
    'kebab-case': string;
    snake_case: string;
};
export type Case = keyof typeof CASES;
/** Code is named in the case of the first pattern that matches it. What \`isNamed\` says a framework names keeps its name, and so do files of types. */
export declare const filenameCase: (cases: Record<FilePattern, Case>, isNamed?: (repo: Repo) => (file: string) => boolean) => Check[];
/** A test sits beside the one file it tests, and is named after it: `price.test.ts` for `price.ts`. */
export declare const colocatedTests: () => Check;
export {};
