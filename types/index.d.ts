import type { Config, Pack, Tenet, Tool } from './engine/types.js';
export { exampleProblems } from './engine/examples.js';
export { fileIn, targetIn } from './engine/paths.js';
export type { Check, Config, Files, Finding, Job, LintRules, Pack, FilePattern, Folders, Project, Repo, Review, Rule, Source, Tenet, Tool, } from './engine/types.js';
/** What a project decides for itself, in its tenets.config.ts. */
export declare const defineTenets: (config: Config) => Config;
/** One thing you hold to be true of good code. */
export declare const defineTenet: (tenet: Tenet) => Tenet;
/** Tenets that belong together, for more than one project to use. */
export declare const definePack: (pack: Pack) => Pack;
/** A tool that does a job in place of the one Tenets brings. */
export declare const defineTool: (tool: Tool) => Tool;
export { SLOW_TEST, SLOW_TEST_RUN } from './engine/types.js';
