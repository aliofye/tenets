import { readIfThere, readRepoFile, repoFiles } from '../../../core/repoFiles';
import type { Apart, Door, Guard, LayerRule, Project } from '../../../core/types';
import { isModule, layerBreaks, oneSided } from './imports';
import { longStrings } from './longStrings';
import { ruleBreaks } from './ownRules';
import { apartRules, doorRules, isInOneOf } from './places';
import { hiddenInputs, pureRule } from './pure';
import { doorWords, retiredWords } from './words';

/** The files that are text: what a person or an agent reads. */
const isText = (file: string): boolean => /\.(ts|tsx|js|css|html|md|json|jsonc)$/.test(file);

const doorsOf = ({ config, stack }: Project): Door[] => [...stack.flatMap(({ doors = [] }) => doors), ...(config.doors ?? [])];
const apartOf = ({ config, stack }: Project): Apart[] => [...stack.flatMap(({ apart = [] }) => apart), ...(config.apart ?? [])];
const ownModules = ({ config }: Project): string[] => repoFiles().filter((file) => isModule(file) && !config.generated?.test(file));
/** The modules of the app itself, without its scripts and settings. */
const appModules = (project: Project): string[] => {
  const { source } = project.config;
  return ownModules(project).filter((file) => !source || isInOneOf(source, file));
};
const promptFiles = ({ config }: Project): string[] => repoFiles().filter((file) => file.endsWith('.md') && isInOneOf(config.prompts?.folders ?? [], file));

/** Every import rule at once, so an exception is known to be needed or not. */
export const importProblems = (project: Project): string[] => {
  const { config, stack } = project;
  const modules = ownModules(project);
  const rules: LayerRule[] = [
    ...stack.flatMap(({ layers = [] }) => layers),
    ...(config.layers ?? []),
    ...doorRules(doorsOf(project)),
    ...apartRules(apartOf(project)),
    ...pureRule(config.pure ?? [], doorsOf(project)),
  ];
  const lonely = config.shared ? oneSided(config.shared, modules, readRepoFile) : [];
  return [...layerBreaks(rules, modules, readRepoFile, config.exceptions), ...lonely.map((file) => `${file}: only one side uses it, so it belongs there`)];
};

const longTexts = ({ config, ...rest }: Project): string[] => {
  const { folders = [], limit = 160 } = config.prompts ?? {};
  const tops = new Set(folders.map((folder) => folder.split('/')[0]));
  const covers = (file: string) => tops.has(file.split('/')[0]) && !isInOneOf(folders, file);
  const instead = `move it to a file in ${folders[0] ?? 'prompts'}, where it reads as text and changes without touching code`;
  return longStrings({ covers, limit, instead }, ownModules({ config, ...rest }), readRepoFile);
};

const retired = ({ config }: Project): string[] => {
  const files = repoFiles().filter((file) => isText(file) && file !== 'tenets.config.ts' && !config.generated?.test(file));
  return retiredWords(config.retired ?? [], files, readRepoFile);
};

/** A guard for a project that has something for it to look at. */
const guard = (isOn: boolean, name: string, keeps: string, finds: () => string[]): Guard[] => (isOn ? [{ name, keeps, finds }] : []);

/** The checks a project turns on by saying what it has: its doors' words, its pure modules, its prompts, its retired words. */
export const lawGuards = (project: Project): Guard[] => {
  const { pure = [], prompts, retired: words, rules = [] } = project.config;
  const doors = doorsOf(project);
  const speaks = doors.some((door) => door.words ?? door.promptWords);
  return [
    ...guard(speaks, 'Doors', 'Only what is behind its door knows an outside system by name', () =>
      doorWords(doors, { code: appModules(project), prompts: promptFiles(project) }, readRepoFile),
    ),
    ...guard(pure.length > 0, 'Pure core', 'What works something out takes all it needs as input', () => hiddenInputs(pure, appModules(project), readRepoFile)),
    ...guard(prompts !== undefined, 'Long texts', 'Prompts live in files, not inside the code', () => longTexts(project)),
    ...guard(rules.length > 0, 'Own rules', 'The rules this project made for itself', () =>
      rules.flatMap((rule) => ruleBreaks(rule, appModules(project), readIfThere)),
    ),
    ...guard(words !== undefined, 'Retired words', 'Nothing speaks of what the project no longer has', () => retired(project)),
  ];
};
