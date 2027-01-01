import type { Check, FilePattern } from '../engine/types.js';
declare const CASES: {
    PascalCase: RegExp;
    camelCase: RegExp;
    'kebab-case': RegExp;
    snake_case: RegExp;
};
export type Case = keyof typeof CASES;
/** Files are named in the case of the first pattern that matches them. What a tool or framework wrote keeps its name. */
export declare const filenameCase: (cases: Record<FilePattern, Case>) => Check;
/** A test sits beside the one file it tests, and is named after it: `price.test.ts` for `price.ts`. */
export declare const colocatedTests: () => Check;
export {};
