import type { Check, FilePattern, Where } from '../engine/types.js';
export interface LineRule {
    /** What to look for in each line, or what answers with the lines (from 1) that break it. */
    pattern: RegExp | ((source: string, file: string) => number[]);
    /** Where to look: everywhere when not said. */
    files?: Where;
    /** Where not to. */
    ignores?: FilePattern[];
    /** Look in every file with text, such as documents and settings, comments too, instead of only in code. */
    inTexts?: boolean;
}
/** No line says something. */
export declare const lines: ({ pattern, files, ignores, inTexts }: LineRule) => Check;
