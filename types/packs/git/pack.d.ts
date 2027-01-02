import type { Pack } from '../../engine/types.js';
import type { CommitOptions } from './commitMessage.js';
export interface GitOptions extends CommitOptions {
    /** Whether the project keeps a changelog. `tenets new` turns it on. When not said, only one with the `library` pack is held to it. */
    changelog?: boolean;
}
export declare const git: ({ types, letters, changelog: isKept }?: GitOptions) => Pack;
