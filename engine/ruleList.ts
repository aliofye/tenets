import type { Project, RuleOn } from './types';

const PRESET = 'preset';

/** The rules the project's tools have on, each with the tenet it comes from. */
export const rulesOf = async (project: Project): Promise<RuleOn[]> => {
  const found = await Promise.all(project.tools.flatMap(({ rules }) => (rules ? [rules(project)] : [])));
  return found.flat();
};

/** Every rule on a line of its own, and how many there are. */
export const ruleList = (rules: RuleOn[]): string => {
  const width = Math.max(0, ...rules.map(({ name }) => name.length));
  const presets = rules.filter(({ from }) => from === undefined).length;
  return [
    ...rules.map(({ name, from = PRESET }) => `${name.padEnd(width)}  ${from}`),
    '',
    `${rules.length} lint rules are on: ${rules.length - presets} named by a tenet or by this project, and ${presets} from the linter's presets`,
  ].join('\n');
};
