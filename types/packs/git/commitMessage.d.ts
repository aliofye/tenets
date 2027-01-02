import type { Check } from '../../engine/types.js';
export interface CommitOptions {
    /** The kinds of change a subject may start with. */
    types?: string[];
    /** The most letters a subject may have. */
    letters?: number;
}
export declare const TYPES: string[];
/** What is wrong with a subject, or nothing. */
export declare const subjectProblem: (subject: string, { types, letters }?: CommitOptions) => string | undefined;
/** Looks at the subject of a commit: the first line that is no comment of git's and has something on it. */
export declare const messageCheck: (options: CommitOptions) => Check;
