import type { Config, Part } from './core/types';

export { breaking, type RatchetRule, stale } from './core/ratchet';
export { readIfThere, readRepoFile, repoFiles } from './core/repoFiles';
export type { App, Config, Guard, Import, LayerRule, NameRules, Project, Part } from './core/types';
export { isModule, layerBreaks, oneSided } from './stack/typescript/checks/imports';
export { literals } from './stack/typescript/checks/literals';
export { type LongStringRule, longStrings } from './stack/typescript/checks/longStrings';

/** What a project decides for itself, in its seed.config.ts. */
export const defineSeed = (config: Config): Config => config;

/** A part of the project's own, to list among the others. */
export const definePart = (part: Part): Part => part;
