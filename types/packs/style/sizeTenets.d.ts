import type { Tenet } from '../../engine/types.js';
/** How big things may get. */
export interface Sizes {
    /** Lines in a function, nested ones counted on their own: 30 when not said. */
    functionLines?: number;
    /** Lines in a function of a `.tsx` file, where markup takes lines without adding logic: 40. */
    componentLines?: number;
    /** Lines in a file: 400. */
    fileLines?: number;
    /** Lines in a `.tsx` file: 300. */
    componentFileLines?: number;
}
export declare const sizeTenets: (sizes: Sizes) => Tenet[];
