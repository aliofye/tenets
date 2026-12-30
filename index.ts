import type { Base, Config, Rule } from './core/types';

export { breaking, type RatchetRule, stale } from './core/ratchet';
export { readIfThere, readRepoFile, repoFiles } from './core/repoFiles';
export type {
  Apart,
  Base,
  Config,
  Door,
  Exception,
  Guard,
  Import,
  LayerRule,
  MacWindow,
  NameRules,
  OwnMeasure,
  Perf,
  Place,
  Project,
  Retired,
  Rule,
} from './core/types';
export { isModule, layerBreaks, oneSided } from './stack/typescript/checks/imports';
export { literals } from './stack/typescript/checks/literals';
export { type LongStringRule, longStrings } from './stack/typescript/checks/longStrings';

/** What a project decides for itself, in its tenets.config.ts. */
export const defineTenets = (config: Config): Config => config;

/** A base of the project's own, to list among the others. */
export const defineBase = (base: Base): Base => base;

/** A rule of the project's own, for a file that holds one: list it under `rules` in tenets.config.ts. */
export const defineRule = (rule: Rule): Rule => rule;
