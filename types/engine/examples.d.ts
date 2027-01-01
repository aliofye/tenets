import type { Folders, Pack, Tenet } from './types.js';
/**
 * Tries a tenet's example: its checks must find each line marked `✗`, and no other. Give it the packs the tenet's folders
 * come from. A tenet that is only taught, or whose check needs more than files, has no example to try.
 */
export declare const exampleProblems: (tenet: Tenet, packs: Pack[], folders?: Folders) => Promise<string[]>;
