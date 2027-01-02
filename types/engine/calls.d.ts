/** A call in some code: the line it starts on, what it is given, and the code that follows it. */
export interface Call {
    line: number;
    args: string[];
    after: string;
}
/** Every call whose start, up to its opening bracket, matches. */
export declare const callsTo: (start: RegExp, source: string) => Call[];
