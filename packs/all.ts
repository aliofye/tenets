import type { Pack } from '../engine/types';
import * as packs from './index';

/** Every pack Tenets brings, by the name `tenets.config.ts` imports it by. */
export const PACKS: Record<string, () => Pack> = packs;

/** Every pack with every tenet it has, those a project has to ask for too. */
export const WHOLE: Pack[] = Object.values({ ...PACKS, git: () => packs.git({ changelog: true }) }).map((make) => make());

/** The packs every project has: each is a git repo that needs a structure. */
export const ALWAYS: Pack[] = [packs.architecture(), packs.git()];
