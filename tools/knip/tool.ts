import { MADE, writeMade } from '../../engine/guide';
import { fieldsOf } from '../../engine/json';
import { ignoredIn } from '../../engine/project';
import { runTool } from '../../engine/runTool';
import { parseLoose } from '../../engine/source';
import type { Finding, Project, Tool } from '../../engine/types';

const SETTINGS = ['knip.jsonc', 'knip.json', 'knip.ts', 'knip.js', 'knip.config.ts', 'knip.config.js', '.knip.json', '.knip.jsonc'];
/** Where a project without settings starts, beside what its package.json says. A program also starts at a page, whose scripts Bun follows. */
const START = ['*.config.ts', '**/*.html'];
/** Where Knip starts when its settings don't say, which a list of one's own takes the place of. */
const DEFAULT = ['', 'src/'].map((folder) => `${folder}{index,cli,main}.{js,mjs,cjs,jsx,ts,tsx,mts,cts}!`);
/** The settings Knip runs by: the project's own, with what Tenets knows of besides. */
const MERGED = 'knip.ts';

/** The project's own settings, as code that gives them: what a file says, or what it exports. */
const ownSettings = ({ read }: Project['repo']): string | undefined => {
  const name = SETTINGS.find((file) => read(file) !== null);
  if (name?.includes('.json') === true) {
    return `const own = ${JSON.stringify(parseLoose(read(name) ?? ''))};`;
  }
  if (name !== undefined) {
    return `import given from '../../${name}';\nconst own = typeof given === 'function' ? await given({}) : given;`;
  }
  const said = fieldsOf(parseLoose(read('package.json') ?? '{}')).knip;
  return said === undefined ? undefined : `const own = ${JSON.stringify(said)};`;
};

const textsIn = (value: unknown): string[] => {
  if (typeof value === 'string') {
    return [value];
  }
  return typeof value === 'object' && value !== null ? Object.values(value).flatMap(textsIn) : [];
};

/** What a package gives out is often built, and not there yet: then the sources it may be built from, as `src/index` for `dist/index.js`. */
const builtFrom = ({ read, files }: Project['repo']): string[] => {
  const { exports, main, module, types, bin } = fieldsOf(parseLoose(read('package.json') ?? '{}'));
  const there = new Set(files);
  const built = textsIn([exports, main, module, types, bin])
    .map((path) => path.replace(/^\.\//, ''))
    .filter((path) => path.includes('/') && !there.has(path))
    .map((path) => path.replace(/(?:\.d)?\.[cm]?[jt]sx?$/, '').split('/'));
  const sources = built.flatMap((parts) => parts.slice(1).map((_, index) => `src/${parts.slice(index + 1).join('/')}.{ts,tsx,mts,cts,js,jsx,mjs,cjs}`));
  return [...new Set(sources)];
};

const mergedSettings = (project: Project): string => {
  const own = ownSettings(project.repo);
  const folders = ignoredIn(project).map((folder) => `**/${folder}/**`);
  const config = ['tenets.config.ts', ...SETTINGS.filter((name) => !name.includes('.json') && project.repo.read(name) !== null), ...builtFrom(project.repo)];
  // What is in a folder nobody looks at still uses what it imports.
  const more = JSON.stringify({ config, folders, start: own === undefined ? START : DEFAULT });
  return `${own ?? 'const own = {};'}
const { config, folders, start } = ${more};
const withMore = (entry, more) => [entry ?? start, more].flat();
// With workspaces, Knip reads entries only there.
const spaces = own.workspaces && { '.': {}, ...own.workspaces };
const withFolders = ([name, said]) => [name, name === '.' || (folders.length > 0 && said.entry) ? { ...said, entry: withMore(said.entry, name === '.' ? [...config, ...folders] : folders) } : said];
export default {
  ...own,
  ...(spaces ? { workspaces: Object.fromEntries(Object.entries(spaces).map(withFolders)) } : { entry: withMore(own.entry, [...config, ...folders]) }),
  ignore: [own.ignore ?? [], folders].flat(),
  // What Tenets adds may be more than it needs.
  treatConfigHintsAsErrors: false,
};
`;
};

/** What Knip's words for a kind of thing mean. The rest are kinds of what a file exports. */
const SAID: Record<string, (name: string) => string> = {
  files: () => 'nothing uses this file',
  dependencies: (name) => `nothing uses the package ${name}`,
  devDependencies: (name) => `nothing uses the package ${name}`,
  optionalPeerDependencies: (name) => `uses ${name}, which package.json names only as an optional peer`,
  unlisted: (name) => `uses ${name}, which package.json lacks`,
  binaries: (name) => `runs ${name}, which no package here brings`,
  unresolved: (name) => `imports ${name}, which is not there`,
};

interface Item {
  name: string;
  line?: number;
}
/** Knip 5 gives the enums as an object, and the files nobody uses beside the issues. A project with its own Knip has that one run. */
type Kind = (Item | Item[])[] | Record<string, Item[]>;
type Issue = { file: string } & Record<string, Kind | string>;
interface Report {
  files?: string[];
  issues: Issue[];
}

const isReport = (value: unknown): value is Report => Array.isArray(fieldsOf(value).issues);

const itemsOf = (items: Kind | string): Item[] => (typeof items === 'string' ? [] : Object.values(items).flat());

const findingsOf = ({ file, ...kinds }: Issue): Finding[] =>
  Object.entries(kinds).flatMap(([kind, items]) =>
    // One thing exported by two names comes as a list of them.
    itemsOf(items).map(({ name, line }) => {
      const says = SAID[kind]?.(name) ?? `nothing else uses ${name}`;
      return { file, ...(line === undefined ? {} : { line }), says };
    }),
  );

const reportIn = (said: string): Finding[] => {
  const line = said.split('\n').find((one) => /^\{"(?:files|issues)"/.test(one));
  if (line === undefined) {
    return [];
  }
  const report: unknown = JSON.parse(line);
  if (!isReport(report)) {
    return [{ says: said }];
  }
  const { files = [], issues } = report;
  return [...files.map((file) => ({ file, says: 'nothing uses this file' })), ...issues.flatMap(findingsOf)];
};

export const knip: Tool = {
  name: 'knip',
  job: 'unused',
  runs: ['knip'],
  finds: async (project) => {
    writeMade(project.repo.root, MERGED, mergedSettings(project));
    const { ok, said } = await runTool(['knip', '--no-progress', '--reporter', 'json', '--config', `${MADE}/${MERGED}`], project.repo.root);
    const findings = reportIn(said);
    // It also fails over its own settings, and says so in words.
    return ok || findings.length > 0 ? findings : [{ says: said }];
  },
};
