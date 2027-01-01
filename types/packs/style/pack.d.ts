import { type Case } from '../../checks/index.js';
import type { FilePattern, Pack } from '../../engine/types.js';
import { type Sizes } from './sizeTenets.js';
export type StyleOptions = Sizes & {
    /** The case files are named in, by where they are: the first place that holds a file decides. */
    fileNames?: Record<FilePattern, Case>;
};
/** One opinion out of many. Leave it out, or take it with sizes of your own. */
export declare const style: ({ fileNames, ...sizes }?: StyleOptions) => Pack;
