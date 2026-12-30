import type { Pack } from '../engine/types';
import * as packs from './index';

/** Every pack Tenets brings, by the name `tenets.config.ts` imports it by. */
export const PACKS: Record<string, () => Pack> = packs;

/** The packs every project has: each is a git repo that needs a structure. */
export const ALWAYS: Pack[] = [packs.architecture(), packs.git()];
