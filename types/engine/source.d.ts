/** The source without its comments, which may name anything as an example, each line kept where it was. */
export declare const withoutComments: (source: string) => string;
/** A pattern that keeps no place between two tries, as one with the `g` or `y` flag does. */
export declare const withoutPlace: (pattern: RegExp) => RegExp;
/** The line, counted from 1, that a place in a text is on. */
export declare const lineAt: (source: string, index: number) => number;
/** Settings written as JSON with comments and trailing commas, as TypeScript and most tools allow. */
export declare const parseLoose: (text: string) => unknown;
