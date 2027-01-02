import type { Check } from '../engine/types.js';
/** No comment turns a check off. This is no lint rule, since such a comment could turn that off too. */
export declare const suppressions: ({ ignores }?: {
    ignores?: string[];
}) => Check;
