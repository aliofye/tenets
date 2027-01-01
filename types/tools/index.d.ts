import type { Tool } from '../engine/types.js';
export { test as bunTest } from './bun/test.js';
export { vitest } from './vitest/tool.js';
/** The tool for each job, unless a project brings its own: Bun's, but for unused code, which Bun has no tool for. To move every project to another one, list it here instead. */
export declare const TOOLS: Tool[];
