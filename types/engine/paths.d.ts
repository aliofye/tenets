import type { FilePattern, Folders } from './types.js';
/** Whether a file matches one of the patterns. A pattern with an ending is that file alone; one without may be a folder or a module. */
export declare const fileIn: (patterns: FilePattern[]) => ((file: string) => boolean);
/** Whether what an import reaches, written without its ending, matches one of the patterns. */
export declare const targetIn: (patterns: FilePattern[]) => ((target: string) => boolean);
/** Each pattern with its `{folder}`s filled in, once for each folder of that name, and not at all when there is none. */
export declare const filledIn: (folders: Folders, asked: FilePattern[]) => FilePattern[];
/** A text with each `{folder}` as the project's own path. A folder it has none of keeps its name. */
export declare const filledText: (folders: Folders, text: string) => string;
/** A pattern as the globs other tools take: the file or folder itself, and all that is in it. */
export declare const globsOf: (pattern: FilePattern) => string[];
