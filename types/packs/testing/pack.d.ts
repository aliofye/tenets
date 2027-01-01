import type { Pack } from '../../engine/types.js';
type TestingOptions = {
    /** All of them together. */
    maxSeconds?: number;
};
export declare const testing: ({ maxSeconds }?: TestingOptions) => Pack;
export {};
