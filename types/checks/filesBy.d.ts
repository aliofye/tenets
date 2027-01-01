import type { Repo } from '../engine/types.js';
type FilesBy = (repo: Repo) => string[];
/** What a program says that waits for requests by itself, and so has to be stopped. */
export declare const LISTENS: RegExp;
/** What a server says, whichever library it is built with. */
export declare const SERVES: RegExp;
/** The code of a server, wherever the project keeps it: what answers requests, and all that imports. */
export declare const serverFiles: FilesBy;
/** The code of a server and the types it takes from elsewhere, which may say what it sends. */
export declare const apiFiles: FilesBy;
/** The modules that import one of these packages, wherever they are. */
export declare const importing: (...packages: string[]) => FilesBy;
export {};
