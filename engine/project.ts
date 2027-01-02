import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { fieldsOf } from './json';
import { filledIn, filledText } from './paths';
import { diskOf, repoOf } from './repo';
import type { Config, FilePattern, Folders, Job, Pack, Project, Repo, Tenet, Tool } from './types';

/** The packs asked for and those they need, each once and after what it builds on. One the project lists itself, with its options, goes before the same one another pack brings. */
export const withNeeds = (asked: Pack[]): Pack[] => {
  const listed = new Map(asked.map((pack) => [pack.name, pack]));
  const each = (pack: Pack): Pack[] => {
    const own = listed.get(pack.name) ?? pack;
    return [...(own.needs ?? []).flatMap(each), own];
  };
  return [...new Map(asked.flatMap(each).map((pack) => [pack.name, pack])).values()];
};

const foldersOf = (packs: Pack[], config: Config): Folders => Object.fromEntries([...packs, config].flatMap(({ folders = {} }) => Object.entries(folders)));

/** Whether the project has one of the files something is known by, or its package.json one of the packages. */
const isThere = (read: Repo['read'], { packages = [], files = [] }: NonNullable<Pack['detects']>): boolean => {
  // By its text, so one with a mistake in it is for the tool that reads it to speak of.
  const needed = [...(read('package.json') ?? '').matchAll(/"(?:devD|peerD|d)ependencies"\s*:\s*\{(?<names>[^}]*)\}/g)]
    .map(([, names = '']) => names)
    .join('\n');
  return files.some((file) => read(file) !== null) || packages.some((name) => needed.includes(`"${name}":`));
};

/** The tool for each job: the project's own, or the one its packs bring. Of those one pack brings for a job, one the project uses already takes the place of the one for every project. */
const toolsOf = (packs: Pack[], { tools = {} }: Config, read: Repo['read']): Tool[] => {
  const brought = packs.flatMap(({ tools: all = [] }) => {
    const used = all.filter(({ detects }) => detects !== undefined && isThere(read, detects));
    return [...used, ...all.filter(({ job, detects }) => detects === undefined && !used.some((tool) => tool.job === job))];
  });
  return [...brought.filter(({ job }) => tools[job] === undefined), ...Object.values(tools).filter((tool) => tool !== false)];
};

/** The config is wrong when it speaks of a tenet nobody has, or two have one id. */
const checkIds = (tenets: Tenet[], { rules = {} }: Config) => {
  const ids = tenets.map(({ id }) => id);
  const twice = ids.find((id, index) => ids.indexOf(id) !== index);
  if (twice !== undefined) {
    throw new Error(`Two tenets are called ${twice}`);
  }
  const unknown = Object.keys(rules).find((id) => !ids.includes(id));
  if (unknown !== undefined) {
    throw new Error(`tenets.config.ts speaks of ${unknown}, and there is no such tenet. \`tenets list\` shows them all`);
  }
};

type Disk = Parameters<typeof repoOf>[0];
interface Asked {
  onlyAffected?: boolean;
  changed?: Project['changed'];
}

/** Everything about a project, from its files and its config. `always` are packs every project has. What is asked about is all of it, unless it is for a commit or a review: see `Project`. */
export const projectOf = (disk: Disk, config: Config, always: Pack[] = [], { onlyAffected = false, changed }: Asked = {}): Project => {
  const packs = withNeeds([...always.filter(({ name }) => !config.packs.some((pack) => pack.name === name)), ...config.packs]);
  const all = [...packs.flatMap(({ tenets = [] }) => tenets), ...(config.tenets ?? [])];
  checkIds(all, config);
  const held = all.filter(({ withPack }) => withPack === undefined || packs.some(({ name }) => name === withPack));
  const folders = foldersOf(packs, config);
  const isOff = ({ id }: Tenet) => config.rules?.[id]?.severity === 'off';
  const tools = toolsOf(packs, config, disk.read);
  const ignores: FilePattern[] = [...packs.flatMap((pack) => pack.ignores?.(disk.read) ?? []), ...(config.ignores ?? [])];
  const about: Omit<Project, 'repo'> = {
    onlyAffected,
    ...(changed && { changed }),
    config,
    packs,
    tenets: held.filter((tenet) => !isOff(tenet)),
    waiting: all.filter((tenet) => !held.includes(tenet)),
    off: held.flatMap((tenet) => {
      const rule = config.rules?.[tenet.id];
      return rule?.severity === 'off' ? [{ tenet, reason: rule.reason }] : [];
    }),
    tools,
    fill: (text) => filledText(folders, text),
  };
  const ask = async (job: Job, repo: Repo) => tools.find((tool) => tool.job === job)?.finds({ ...about, repo }) ?? Promise.resolve([]);
  return { ...about, repo: repoOf(disk, { folders, ignores, include: config.include, ask }) };
};

/** The folders in a project that a tool or framework writes, with every `{folder}` filled in. */
export const ignoredIn = ({ packs, config, repo }: Project): FilePattern[] => [
  ...packs.flatMap(({ ignores }) => ignores?.(repo.read) ?? []),
  ...filledIn(foldersOf(packs, config), config.ignores ?? []),
];

/** Whether the project uses what a pack is about. */
export const isUsed = (read: Repo['read'], { detects = {}, ignores }: Pack): boolean => isThere(read, detects) || (ignores?.(read).length ?? 0) > 0;

/** Whether this is a config at all. Its own type check holds it to the rest. */
const isConfig = (value: unknown): value is Config => Array.isArray(fieldsOf(value).packs);

/** The project in a folder, as its tenets.config.ts describes it. */
export const loadProject = async (root: string, always: Pack[], asked: Asked = {}): Promise<Project> => {
  const file = join(root, 'tenets.config.ts');
  if (!existsSync(file)) {
    throw new Error('There is no tenets.config.ts here: run this at the top of a project, or `tenets add` to make one.');
  }
  const { default: config } = fieldsOf(await import(file));
  if (!isConfig(config)) {
    throw new Error('tenets.config.ts gives no `packs`: it ends in `export default defineTenets({ packs: [] })`');
  }
  return projectOf(diskOf(root), config, always, asked);
};
