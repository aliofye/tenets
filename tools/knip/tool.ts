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
  unlisted: (name) => `uses ${name}, which package.json lacks`,
  binaries: (name) => `runs ${name}, which no package here brings`,
  unresolved: (name) => `imports ${name}, which is not there`,
};

type Item = { name: string; line?: number };
type Issue = { file: string } & Record<string, Item[] | string>;

const findingsOf = ({ file, ...kinds }: Issue): Finding[] =>
  Object.entries(kinds).flatMap(([kind, items]) =>
    // One thing exported by two names comes as a list of them.
    (typeof items === 'string' ? [] : items).flat().map(({ name, line }) => {
      const says = SAID[kind]?.(name) ?? `nothing else uses ${name}`;
      return { file, ...(line === undefined ? {} : { line }), says };
    }),
  );

export const knip: Tool = {
  name: 'knip',
  job: 'unused',
  runs: ['knip'],
  settings: SETTINGS,
  finds: async ({ repo }) => {
    const { ok, said } = await runTool(['knip', '--no-progress', '--reporter', 'json'], repo.root);
    const report = said.split('\n').find((line) => line.startsWith('{"issues"'));
    // eslint-disable-next-line typescript/no-unsafe-type-assertion -- the part of Knip's report that is read.
    const issues = report === undefined ? [] : (JSON.parse(report) as { issues: Issue[] }).issues;
    const findings = issues.flatMap(findingsOf);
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
