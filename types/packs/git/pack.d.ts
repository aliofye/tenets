import type { Pack } from '../../engine/types.js';
import type { CommitOptions } from './commitMessage.js';
export interface GitOptions extends CommitOptions {
    /** Whether the project keeps a changelog. It is off when not said, and `tenets new` turns it on. */
    changelog?: boolean;
}
export declare const git: ({ types, letters, changelog: isKept }?: GitOptions) => Pack;
