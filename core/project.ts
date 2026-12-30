import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { STACK } from '../stack';
import type { Config, Guard, Project, Part } from './types';

const known = (name: string): Part => {
  const found = STACK.find((part) => part.name === name);
  if (!found) throw new Error(`seed knows no "${name}". It knows ${STACK.map((part) => part.name).join(', ')}.`);
  return found;
};

/** The parts asked for and those they need, each once and after what it builds on. Every project is a git repo. */
export const withNeeds = (asked: (string | Part)[]): Part[] => {
  const each = (item: string | Part): Part[] => {
    const part = typeof item === 'string' ? known(item) : item;
    return [...(part.needs ?? []).flatMap(each), part];
  };
  return [...new Set(['git', ...asked].flatMap(each))];
};

const either = (patterns: (RegExp | null | undefined)[]): RegExp | undefined => {
  const given = patterns.filter((pattern) => !!pattern);
  return given.length > 0 ? new RegExp(given.map(({ source }) => `(?:${source})`).join('|')) : undefined;
};

/** The config with the files other tools write, such as shadcn's, among those that keep their names and look. */
export const withToolFiles = (config: Config, stack: Part[]): Config => {
  const tools = stack.map(({ toolFiles }) => toolFiles?.());
  return { ...config, generated: either([config.generated, ...tools]), names: { ...config.names, kebabCase: either([config.names?.kebabCase, ...tools]) } };
};

/** The project in the folder the command runs in, as its seed.config.ts describes it. */
export const loadProject = async (root: string): Promise<Project> => {
  const file = join(root, 'seed.config.ts');
  if (!existsSync(file)) throw new Error('There is no seed.config.ts here: run this at the top of a project, or `seed add` to make one.');
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the file's own type check holds it to Config.
  const { default: config } = (await import(file)) as { default: Config };
  const stack = withNeeds(config.stack);
  return { config: withToolFiles(config, stack), stack };
};

/** Every check the project has: its stack's, then its own. */
export const guardsOf = (project: Project): Guard[] => [...project.stack.flatMap(({ guards }) => guards?.(project) ?? []), ...(project.config.guards ?? [])];
