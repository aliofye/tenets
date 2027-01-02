import type { Check, FilePattern, Repo } from '../engine/types.js';
declare const CASES: {
    PascalCase: RegExp;
    camelCase: RegExp;
    'kebab-case': RegExp;
    snake_case: RegExp;
};
export type Case = keyof typeof CASES;
/** Files are named in the case of the first pattern that matches them. What a tool wrote keeps its name, and so does what `isNamed` says a framework names. */
export declare const filenameCase: (cases: Record<FilePattern, Case>, isNamed?: (repo: Repo) => (file: string) => boolean) => Check;
/** A test sits beside the one file it tests, and is named after it: `price.test.ts` for `price.ts`. */
export declare const colocatedTests: () => Check;
export {};
