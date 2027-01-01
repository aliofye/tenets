import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { ignoredIn } from '../../engine/project';
import { runTool } from '../../engine/runTool';
import type { Finding, Tool } from '../../engine/types';
import { leaveOut } from '../../setup/leaveOut';
import { startSettings } from '../../setup/settingsFile';

const SETTINGS = ['knip.jsonc', 'knip.json', 'knip.ts', 'knip.js', 'knip.config.ts', 'knip.config.js', '.knip.json', '.knip.jsonc'];
/** A program also starts at a page, whose scripts Bun follows. */
const START = '{\n  "$schema": "https://unpkg.com/knip@6/schema.json",\n  "entry": ["*.config.ts", "**/*.html"],\n}\n';

/** Where Knip starts when its settings don't say, which a list of one's own takes the place of. */
const DEFAULT = ['', 'src/'].map((folder) => `${folder}{index,cli,main}.{js,mjs,cjs,jsx,ts,tsx,mts,cts}!`);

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

type Item = { name: string; line?: number };
/** Knip 5 gives the enums as an object, and the files nobody uses beside the issues. A project with its own Knip has that one run. */
type Kind = (Item | Item[])[] | Record<string, Item[]>;
type Issue = { file: string } & Record<string, Kind | string>;
type Report = { files?: string[]; issues: Issue[] };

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
  if (line === undefined) return [];
  // eslint-disable-next-line typescript/no-unsafe-type-assertion -- the part of Knip's report that is read.
  const { files = [], issues } = JSON.parse(line) as Report;
  return [...files.map((file) => ({ file, says: 'nothing uses this file' })), ...issues.flatMap(findingsOf)];
};

export const knip: Tool = {
  name: 'knip',
  job: 'unused',
  runs: ['knip'],
  settings: SETTINGS,
  finds: async ({ repo }) => {
    const { ok, said } = await runTool(['knip', '--no-progress', '--reporter', 'json'], repo.root);
    const findings = reportIn(said);
    // It also fails over its own settings, and says so in words.
    return ok || findings.length > 0 ? findings : [{ says: said }];
  },
  configure: (project) => {
    const { root } = project.repo;
    const isTheirs = SETTINGS.some((name) => existsSync(join(root, name)));
    startSettings(root, SETTINGS, START);
    const folders = ignoredIn(project);
    const changed = [
      ...leaveOut(root, { files: SETTINGS, key: 'ignore' }, folders),
      // What they import is used, though nobody looks at them.
      ...leaveOut(root, { files: SETTINGS, key: 'entry', otherwise: DEFAULT }, folders),
    ];
    return isTheirs ? [...new Set(changed)] : [];
  },
};
