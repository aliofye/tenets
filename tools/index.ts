import type { Tool } from '../engine/types';
import { knip } from './knip/tool';
import { oxfmt } from './oxfmt/tool';
import { oxlint } from './oxlint/tool';
import { tsc } from './tsc/tool';
import { vitest } from './vitest/tool';

export { looseSettings } from './tsc/tool';

/** The tool for each job, unless a project brings its own. To move every project to another one, make its folder and list it here instead. */
export const TOOLS: Tool[] = [oxlint, oxfmt, knip, vitest, tsc];
