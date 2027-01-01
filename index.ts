import type { Config, Pack, Tenet, Tool } from './engine/types';

export { exampleProblems } from './engine/examples';
export { fileIn, targetIn } from './engine/paths';
export type {
  Check,
  Config,
  Files,
  Finding,
  Job,
  LintRules,
  Pack,
  FilePattern,
  Folders,
  Project,
  Repo,
  Review,
  Rule,
  Source,
  Tenet,
  Tool,
} from './engine/types';
export type { MacWindow, OwnMeasure, PageBudget, Perf, PerfPage } from './perf/types';

/** What a project decides for itself, in its tenets.config.ts. */
export const defineTenets = (config: Config): Config => config;

/** One thing you hold to be true of good code. */
export const defineTenet = (tenet: Tenet): Tenet => tenet;

/** Tenets that belong together, for more than one project to use. */
export const definePack = (pack: Pack): Pack => pack;

/** A tool that does a job in place of the one Tenets brings. */
export const defineTool = (tool: Tool): Tool => tool;
export { SLOW_TEST, SLOW_TEST_RUN } from './engine/types';
