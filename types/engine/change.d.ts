import type { Span } from './types.js';
/** What someone changed and has not pushed to the main branch, committed or not. */
export interface Change {
    /** The commit it starts from. */
    base: string;
    /** The lines added to and taken out of each file. */
    lines: Record<string, string[]>;
    /** Where the added lines are now. */
    spans: Span[];
}
/** Where the work here left the main branch, or the last commit when there is no telling which that is. Null without a commit, or without the history. */
export declare const baseOf: (root: string) => string | null;
/** The changed lines of each file in what `git diff --unified=0` prints. */
export declare const linesIn: (diff: string) => Record<string, string[]>;
/** The change in a repo since a commit, or since it left the main branch. Null when git cannot say what it starts from, as in a clone without its history. */
export declare const changeOf: (root: string, since?: string) => Change | null;
