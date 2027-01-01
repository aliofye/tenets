import type { Check, FilePattern } from '../engine/types.js';
/** Modules that work something out from what they are given: they never read, write, ask the time or take a chance. */
export declare const pure: ({ files, disallow }: {
    files: FilePattern[];
    disallow?: FilePattern[];
}) => Check[];
