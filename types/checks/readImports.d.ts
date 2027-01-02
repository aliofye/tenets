import type { Repo } from '../engine/types.js';
/**
 * An import in a module: a relative one as the path it reaches from the project's top, a package by its name. `values` names
 * what it takes as values, not types: `default`, `*` for all of it or a dynamic import, and each name.
 */
export interface Import {
    target: string;
    line: number;
    typeOnly: boolean;
    values: string[];
}
interface Alias {
    start: string;
    to: string;
}
/** The short forms tsconfig.json gives paths, such as `@/` for `web/`, each from the folder that file is in. */
export declare const aliasesIn: (tsconfig: string | null, folder?: string) => Alias[];
/** Every import in a file's source. */
export declare const importsOf: (file: string, source: string, aliases?: Alias[]) => Import[];
/** The imports of a file in a project, read once however many tenets ask. */
export declare const importsIn: (repo: Repo, file: string) => Import[];
export {};
