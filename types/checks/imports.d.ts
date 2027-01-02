import type { Check, FilePattern, Where } from '../engine/types.js';
/** What modules may import, in the words of ESLint's `no-restricted-imports`. */
export interface ImportRule {
    /** The modules it is about: all of them when not said, so `ignores` then names the only ones that may. */
    files?: Where;
    /** Those among them it isn't about. */
    ignores?: FilePattern[];
    /** What they never import. */
    disallow?: FilePattern[];
    /** What of that they may import all the same or, without `disallow`, all they may import. */
    allow?: FilePattern[];
    /** Only these names of what is disallowed, when the rest is free to take. `use*` stands for every name that starts so. */
    importNames?: string[];
    /** What types may come from all the same, or `true` for anything. */
    allowTypeImports?: FilePattern[] | true;
}
/** Some modules never import others. */
export declare const imports: (rule: ImportRule) => Check;
/** A folder of code for more than one part of the project: a module only one part uses belongs to that part. */
export declare const sharedBy: ({ folder, parts }: {
    folder: FilePattern;
    parts: FilePattern[];
}) => Check;
