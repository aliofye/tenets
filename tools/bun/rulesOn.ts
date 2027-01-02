import { MADE, writeMade } from '../../engine/guide';
import { fieldsIn, fieldsOf } from '../../engine/json';
import { runtime } from '../../engine/runtime';
import type { Project, RuleOn } from '../../engine/types';
import { isOn, lintOf, ruleSettings } from './ruleSettings';
import { runBun } from './runBun';

/** The settings the linter is asked about, apart from those it runs with, which a check may be reading. */
const ASKED = 'lint.asked.json';

type Rules = Record<string, unknown>;
interface Settings {
  rules?: Rules;
  overrides?: { rules?: Rules }[];
}

const namesOf = (rules: Rules = {}, on = true): string[] => Object.keys(rules).filter((name) => isOn(rules[name]) === on);

/** Bun prints one plugin's name in another way than it is written in settings. */
const asWritten = (rule: string): string => rule.replace(/^jsx_a11y\//, 'jsx-a11y/');

const settingsIn = (text: string): Settings => {
  const start = text.indexOf('{');
  if (start === -1) {
    throw new Error(`bun lint: ${text}`);
  }
  const { rules, overrides } = fieldsIn(text.slice(start));
  return { rules: fieldsOf(rules), overrides: Array.isArray(overrides) ? overrides.map((one: unknown) => ({ rules: fieldsOf(fieldsOf(one).rules) })) : [] };
};

/** What the project sets for itself, which comes on top. */
const ownRules = ({ repo }: Project): Rules => {
  const { lint } = fieldsOf(runtime().TOML.parse(repo.read('bunfig.toml') ?? ''));
  return fieldsOf(fieldsOf(lint).rules);
};

/** Every rule that is on, wherever in the project it holds: those tenets name, those of the groups that are on, and the project's own. */
export const rulesOn = async (project: Project): Promise<RuleOn[]> => {
  const text = ruleSettings(project);
  writeMade(project.repo.root, ASKED, text);
  // Any name will do: Bun answers with the rules of every group written out, and those of some files apart.
  const { ok, said } = await runBun(['lint', '--no-script', '-c', `${MADE}/${ASKED}`, '--print-config', 'any.ts'], project.repo.root);
  if (!ok) {
    throw new Error(`bun lint: ${said}`);
  }
  const { rules, overrides = [] } = settingsIn(text);
  const own = ownRules(project);
  const off = new Set(namesOf(own, false));
  const from = new Map([
    ...project.tenets.flatMap((tenet) => lintOf([tenet]).flatMap((lint) => namesOf(lint.rules).map((name) => [name, tenet.id] as const))),
    ...namesOf(own).map((name) => [name, 'bunfig.toml'] as const),
  ]);
  const grouped = namesOf(settingsIn(said).rules).map(asWritten);
  const names = new Set([...grouped, ...namesOf(rules), ...overrides.flatMap((one) => namesOf(one.rules)), ...namesOf(own)]);
  return [...names]
    .filter((name) => !off.has(name))
    .toSorted()
    .map((name) => {
      const source = from.get(name);
      return source === undefined ? { name } : { name, from: source };
    });
};
