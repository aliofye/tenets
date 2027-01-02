import { dirname, join } from 'node:path';
import { globsOf } from '../../engine/paths';
import { TESTS } from '../../engine/testFiles';
import type { Check, FilePattern, LintRules, Project, Tenet, Where } from '../../engine/types';
import { libOf } from './strictSettings';

/** What the linter always looks at, besides the plugins the tenets name rules of. */
const PLUGINS = ['typescript', 'unicorn', 'oxc', 'import', 'vitest', 'promise', 'node'];

type Rules = Record<string, unknown>;

const OFF = new Set<unknown>(['off', 'allow', 0]);
export const isOn = (setting: unknown): boolean => !OFF.has([setting].flat()[0]);

export const lintOf = (tenets: Tenet[]): LintRules[] => tenets.flatMap(({ check = [] }) => [check].flat().flatMap(({ lint }: Check) => (lint ? [lint] : [])));

/** `typescript/no-explicit-any` is a rule of `typescript`, and `eqeqeq` of none. Those of `bun:test` come with `vitest`, which is always on. */
const pluginOf = (rule: string): string[] =>
  rule.includes('/') && !rule.startsWith('tenets/') && !rule.startsWith('bun:test/') ? [rule.replace(/\/[^/]*$/, '')] : [];

const allOff = (rules: Rules): Rules => Object.fromEntries(Object.keys(rules).map((rule) => [rule, 'off']));
const joined = (all: LintRules[]): Rules => Object.fromEntries(all.flatMap(({ rules }) => Object.entries(rules)));
const isWide = ({ files }: LintRules): boolean => files === undefined;

const TSCONFIG = /(?:^|\/)tsconfig(?:\.[\w-]+)?\.json$/;

/** Turns off the rules that ask for newer JavaScript than a folder's tsconfig.json has, and on again in a folder below that has it. Of two configs side by side, the older counts. */
const olderOnes = (all: LintRules[], repo: Project['repo'], globs: (patterns: FilePattern[]) => string[]) => {
  const dated = all.filter((one) => one.lib !== undefined && isWide(one));
  const years = repo.files.filter((file) => TSCONFIG.test(file)).map((file) => ({ folder: dirname(file), year: libOf(file, repo.read) ?? Infinity }));
  return [...new Set(years.map(({ folder }) => folder))]
    .toSorted((one, other) => (one === '.' ? 0 : one.split('/').length) - (other === '.' ? 0 : other.split('/').length))
    .map((folder) => {
      const year = Math.min(...years.filter((one) => one.folder === folder).map((one) => one.year));
      const isNewer = ({ lib = 0 }: LintRules) => lib > year;
      return { files: globs([folder]), rules: { ...joined(dated.filter((one) => !isNewer(one))), ...allOff(joined(dated.filter(isNewer))) } };
    });
};

/** Settings that turn on the rules of every tenet the project holds to. */
export const ruleSettings = ({ tenets, off, repo }: Project): string => {
  const all = lintOf(tenets);
  const wide = joined(all.filter(isWide));
  // The linter brings some rules by itself, so those of a tenet that is off are turned off by name.
  const dropped = allOff(joined(lintOf(off.map(({ tenet }) => tenet)).filter(({ rules }) => !Object.keys(rules).some((rule) => rule in wide))));
  const some = all.filter((one) => !isWide(one));
  // From the top of the project, and not in any folder that has one by the same name.
  const top = repo.root.replaceAll(/[[\]{}*?!]/g, '?');
  const globs = (patterns: Where) =>
    repo.where(patterns).flatMap((pattern) => globsOf(pattern).map((glob) => (glob.startsWith('**') ? glob : `${top}/${glob}`)));
  const overrides = [
    ...some.map(({ rules, files = [] }) => ({ files: globs(files), rules })).filter((one) => one.files.length > 0),
    ...olderOnes(all, repo, globs),
    { files: TESTS, rules: allOff(joined(all.filter(({ ignoreTests }) => ignoreTests === true))) },
  ];
  const plugins = [...new Set([...PLUGINS, ...Object.keys(joined(all)).flatMap(pluginOf)])];
  const settings = {
    jsPlugins: [join(import.meta.dirname, 'plugin/plugin.js')],
    plugins,
    categories: { correctness: 'error', suspicious: 'error', perf: 'error' },
    rules: { ...dropped, ...wide },
    overrides,
  };
  return `${JSON.stringify(settings, null, 2)}\n`;
};
