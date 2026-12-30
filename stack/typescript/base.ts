import { join } from 'node:path';
import { linkSettings, referencesIn } from '../../core/linkSettings';
import { countProblems } from '../../core/ratchet';
import { readIfThere, repoFiles } from '../../core/repoFiles';
import { changeSettings, inPackage } from '../../core/settingsFile';
import type { Base, Config, Guard, NameRules, Project } from '../../core/types';
import { isModule } from './checks/imports';
import { importProblems, lawGuards } from './checks/laws';
import { isNamed, testsWithoutSubject, wrongCase } from './checks/names';
import { placePattern } from './checks/places';
import { DROPPED, silentCatches } from './checks/swallowedErrors';

/** The tools that do the rest, one for each job. To move every project to another one, make its folder and name it here instead. */
const TOOLS = ['oxlint', 'oxfmt', 'knip', 'vitest'];

/** The project's naming rules, which hold for its prompts too. */
const namesOf = ({ names = {}, prompts }: Config): NameRules => {
  const patterns = [names.alsoNamed?.source, ...(prompts?.folders ?? []).map((folder) => `^${placePattern(`${folder}/**/*.md`)}$`)];
  const alsoNamed = patterns.filter((pattern) => pattern !== undefined).join('|');
  return alsoNamed ? { ...names, alsoNamed: new RegExp(alsoNamed) } : names;
};

const nameProblems = ({ config }: Project): string[] => {
  const names = namesOf(config);
  const files = repoFiles().filter((file) => isNamed(names, file));
  return [...wrongCase(names, files), ...testsWithoutSubject(files)];
};

const droppedErrors = ({ config }: Project): string[] => {
  const files = repoFiles(...(config.source ?? [])).filter((file) => isModule(file) && !config.generated?.test(file));
  const why = `show the error to the person, return it, or log what failed and why; or say why it is safe to drop on a "${DROPPED}<reason>" line directly above`;
  return countProblems({ why, covers: () => true, count: silentCatches, still: config.still?.droppedErrors ?? {} }, files);
};

/** A config that only points to others, as Vite's does, checks nothing unless its parts are built too. */
const typeCheck = (): string[] => ['tsc', ...(referencesIn(readIfThere('tsconfig.json') ?? '').length > 0 ? ['-b'] : []), '--noEmit'];

const guards = (project: Project): Guard[] => [
  { name: 'Layers', keeps: 'Each part of the project imports only what it may', finds: () => importProblems(project) },
  ...lawGuards(project),
  { name: 'File names', keeps: 'A file is named for what it holds, and a test for the file it tests', finds: () => nameProblems(project) },
  { name: 'Dropped errors', keeps: 'No error is dropped without a reason', finds: () => droppedErrors(project) },
  { name: 'Types', keeps: 'Every value is what the code says it is', command: typeCheck() },
];

/** The project's own TypeScript settings stay, and are made strict. */
const typeConfig = (root: string): string[] => {
  const parts = referencesIn(readIfThere(join(root, 'tsconfig.json')) ?? '');
  const strict = inPackage(join(import.meta.dirname, 'strict.json'));
  return (parts.length > 0 ? parts : ['tsconfig.json']).flatMap((file) => changeSettings({ root, file }, {}, (text) => linkSettings(text, [strict], 'last')));
};

export const typescript: Base = {
  name: 'typescript',
  about: 'Strict types, lint, formatting, file names, layers, unused code and tests',
  folder: import.meta.dirname,
  needs: TOOLS,
  tools: ['typescript'],
  guards,
  layers: [
    { from: /^shared\//, never: /^(server|web|mobile)\//, why: 'shared/ is code every side runs, so it can depend on none of them' },
    {
      from: /^(server|web|mobile|shared|desktop)\//,
      never: /^(tenets\.config$|@aliofye\/tenets(\/|$))/,
      why: 'Tenets watches over the app, which must run without it: `bunx tenets copy` gives you a helper as code of your own',
    },
  ],
  devPackages: ['@types/node'],
  configure: typeConfig,
};
