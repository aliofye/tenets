import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { filledIn, filledText } from './places';
import { diskOf, repoOf } from './repo';
import type { Config, Job, Pack, Place, Places, Project, Repo, Tenet, Tool } from './types';

/** The packs asked for and those they need, each once and after what it builds on. One the project lists itself, with its options, goes before the same one another pack brings. */
export const withNeeds = (asked: Pack[]): Pack[] => {
  const listed = new Map(asked.map((pack) => [pack.name, pack]));
  const each = (pack: Pack): Pack[] => {
    const own = listed.get(pack.name) ?? pack;
    return [...(own.needs ?? []).flatMap(each), own];
  };
  return [...new Map(asked.flatMap(each).map((pack) => [pack.name, pack])).values()];
};

const placesOf = (packs: Pack[], config: Config): Places => Object.fromEntries([...packs, config].flatMap(({ places = {} }) => Object.entries(places)));

/** The tool for each job: the project's own, or the one its packs bring. */
const toolsOf = (packs: Pack[], { tools = {} }: Config): Tool[] => {
  const brought = packs.flatMap((pack) => pack.tools ?? []).filter(({ job }) => tools[job] === undefined);
  return [...brought, ...Object.values(tools).filter((tool) => tool !== false)];
};

/** The config is wrong when it speaks of a tenet nobody has, or two have one id. */
const checkIds = (tenets: Tenet[], { except = {}, advice = [] }: Config) => {
  const ids = tenets.map(({ id }) => id);
  const twice = ids.find((id, index) => ids.indexOf(id) !== index);
  if (twice !== undefined) throw new Error(`Two tenets are called ${twice}`);
  const unknown = [...Object.keys(except), ...advice].find((id) => !ids.includes(id));
  if (unknown !== undefined) throw new Error(`tenets.config.ts speaks of ${unknown}, and there is no such tenet. \`tenets list\` shows them all`);
};

type Disk = Parameters<typeof repoOf>[0];

/** Everything about a project, from its files and its config. `always` are packs every project has. */
export const projectOf = (disk: Disk, config: Config, always: Pack[] = []): Project => {
  const packs = withNeeds([...always.filter(({ name }) => !config.packs.some((pack) => pack.name === name)), ...config.packs]);
  const all = [...packs.flatMap(({ tenets = [] }) => tenets), ...(config.tenets ?? [])];
  checkIds(all, config);
  const places = placesOf(packs, config);
  const reasonOf = ({ id }: Tenet) => config.except?.[id];
  const tools = toolsOf(packs, config);
  const generated: Place[] = [...packs.flatMap((pack) => pack.generated?.(disk.read) ?? []), ...(config.generated ?? [])];
  const about: Omit<Project, 'repo'> = {
    config,
    packs,
    tenets: all.filter((tenet) => typeof reasonOf(tenet) !== 'string'),
    off: all.flatMap((tenet) => {
      const reason = reasonOf(tenet);
      return typeof reason === 'string' ? [{ tenet, reason }] : [];
    }),
    tools,
    fill: (text) => filledText(places, text),
  };
  const ask = (job: Job, repo: Repo) => tools.find((tool) => tool.job === job)?.finds({ ...about, repo }) ?? Promise.resolve([]);
  return { ...about, repo: repoOf(disk, { places, generated, source: config.source, ask }) };
};

/** The folders in a project that a tool or framework writes, with every role filled in. */
export const generatedIn = ({ packs, config, repo }: Project): Place[] => [
  ...packs.flatMap(({ generated }) => generated?.(repo.read) ?? []),
  ...filledIn(placesOf(packs, config), config.generated ?? []),
];

/** Whether the project has one of the files a pack is known by, or its package.json one of the packages. */
export const isUsed = (read: Repo['read'], { detects = {}, generated }: Pack): boolean => {
  const { packages = [], files = [] } = detects;
  const text = read('package.json') ?? '';
  return files.some((file) => read(file) !== null) || packages.some((name) => text.includes(`"${name}":`)) || (generated?.(read).length ?? 0) > 0;
};

/** The project in a folder, as its tenets.config.ts describes it. */
export const loadProject = async (root: string, always: Pack[]): Promise<Project> => {
  const file = join(root, 'tenets.config.ts');
  if (!existsSync(file)) throw new Error('There is no tenets.config.ts here: run this at the top of a project, or `tenets add` to make one.');
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the file's own type check holds it to Config.
  const { default: config } = (await import(file)) as { default: Config };
  return projectOf(diskOf(root), config, always);
};
