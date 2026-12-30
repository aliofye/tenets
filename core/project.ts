import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { STACK } from '../stack';
import { toolFoldersIn } from './toolFolders';
import type { Config, Guard, Project, Base } from './types';

const known = (name: string): Base => {
  const found = STACK.find((base) => base.name === name);
  if (!found) throw new Error(`Tenets knows no "${name}". It knows ${STACK.map((base) => base.name).join(', ')}.`);
  return found;
};

/** The parts asked for and those they need, each once and after what it builds on. Every project is a git repo that needs a structure. */
export const withNeeds = (asked: (string | Base)[]): Base[] => {
  const each = (item: string | Base): Base[] => {
    const base = typeof item === 'string' ? known(item) : item;
    return [...(base.needs ?? []).flatMap(each), base];
  };
  return [...new Set(['architecture', 'git', ...asked].flatMap(each))];
};

/** The config with the folders other tools write, such as shadcn's, among those that keep their names and look. */
export const withToolFolders = (config: Config, folders: string[]): Config => {
  if (folders.length === 0) return config;
  const theirs = folders.map((folder) => `(^|/)${folder.replace(/[.+()[\]]/g, String.raw`\$&`)}/`);
  const alsoTheirs = (own?: RegExp) => new RegExp([...(own ? [own.source] : []), ...theirs].join('|'));
  return { ...config, generated: alsoTheirs(config.generated), names: { ...config.names, kebabCase: alsoTheirs(config.names?.kebabCase) } };
};

/** Whether the project has one of the files a base is known by, or its package.json one of the packages. */
const isUsed = (root: string, { packages = [], files = [] }: Base): boolean => {
  if (files.some((name) => existsSync(join(root, name)))) return true;
  const file = join(root, 'package.json');
  const text = existsSync(file) ? readFileSync(file, 'utf8') : '';
  return packages.some((name) => text.includes(`"${name}":`));
};

/** The tools the project uses that its stack doesn't name yet. */
export const unlisted = (root: string, stack: Base[]): string[] =>
  STACK.filter((base) => !stack.includes(base) && (toolFoldersIn(root, [base]).length > 0 || isUsed(root, base))).map(({ name }) => name);

/** The project in the folder the command runs in, as its tenets.config.ts describes it. */
export const loadProject = async (root: string): Promise<Project> => {
  const file = join(root, 'tenets.config.ts');
  if (!existsSync(file)) throw new Error('There is no tenets.config.ts here: run this at the top of a project, or `tenets add` to make one.');
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the file's own type check holds it to Config.
  const { default: config } = (await import(file)) as { default: Config };
  const stack = withNeeds(config.stack);
  return { config: withToolFolders(config, toolFoldersIn(root, stack)), stack };
};

/** Every check the project has: its stack's, then its own. */
export const guardsOf = (project: Project): Guard[] => [...project.stack.flatMap(({ guards }) => guards?.(project) ?? []), ...(project.config.guards ?? [])];
