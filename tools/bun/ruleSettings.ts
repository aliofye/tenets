import { join } from 'node:path';
import { globsOf } from '../../engine/paths';
import { TESTS } from '../../engine/testFiles';
import type { Check, LintRules, Project, Tenet, Where } from '../../engine/types';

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
    { files: TESTS, rules: allOff(joined(all.filter(({ ignoreTests }) => ignoreTests))) },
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
