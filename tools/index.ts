import type { Tool } from '../engine/types';
import { check } from './bun/check';
import { fmt } from './bun/fmt';
import { lint } from './bun/lint';
import { test } from './bun/test';
import { knip } from './knip/tool';
import { stryker } from './stryker/tool';
import { vitest } from './vitest/tool';

export { looseSettings } from './bun/check';
export { test as bunTest } from './bun/test';
export { vitest } from './vitest/tool';

/** The tool for each job, unless a project brings its own: Bun's, but for unused code, which Bun has no tool for. To move every project to another one, list it here instead. */
export const TOOLS: Tool[] = [lint, fmt, knip, test, vitest, check, stryker];
