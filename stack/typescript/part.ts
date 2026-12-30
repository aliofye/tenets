import { countProblems } from '../../core/ratchet';
import { readIfThere, readRepoFile, repoFiles } from '../../core/repoFiles';
import type { Guard, Project, Part } from '../../core/types';
import { isModule, layerBreaks, oneSided } from './checks/imports';
import { isNamed, testsWithoutSubject, wrongCase } from './checks/names';
import { DROPPED, silentCatches } from './checks/swallowedErrors';
import { configure } from './configure';
import { referencesIn } from './linkSettings';

const layerProblems = ({ config, stack }: Project): string[] => {
  const files = repoFiles().filter(isModule);
  const rules = [...stack.flatMap(({ layers = [] }) => layers), ...(config.layers ?? [])];
  const lonely = config.shared ? oneSided(config.shared, files, readRepoFile) : [];
  return [...layerBreaks(rules, files, readRepoFile), ...lonely.map((file) => `${file}: only one side uses it, so it belongs there`)];
};

const nameProblems = ({ config: { names = {} } }: Project): string[] => {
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
  { name: 'Layers', keeps: 'Each part of the project imports only what it may', finds: () => layerProblems(project) },
  { name: 'File names', keeps: 'A file is named for what it holds, and a test for the file it tests', finds: () => nameProblems(project) },
  { name: 'Dropped errors', keeps: 'No error is dropped without a reason', finds: () => droppedErrors(project) },
  { name: 'Types', keeps: 'Every value is what the code says it is', command: typeCheck() },
  { name: 'Lint', keeps: 'Code is small, plain and written one way', command: ['oxlint', '--type-aware', '--report-unused-disable-directives-severity=error'] },
  { name: 'Formatting', keeps: 'Every file is laid out the same', command: ['oxfmt', '--check'] },
  { name: 'Unused code', keeps: 'Nothing is left behind that nothing uses', command: ['knip', '--no-progress'] },
  { name: 'Tests', keeps: 'The project still does what it did', command: ['bun', '--bun', 'vitest', 'run', '--passWithNoTests'], slow: true },
];

export const typescript: Part = {
  name: 'typescript',
  about: 'Strict types, lint, formatting, file names, layers, unused code and tests',
  folder: import.meta.dirname,
  guards,
  layers: [{ from: /^shared\//, never: /^(server|web|mobile)\//, why: 'shared/ is code every side runs, and stands on its own' }],
  format: ['oxfmt'],
  app: { scripts: { test: 'bun --bun vitest run' } },
  alsoCalled: {
    'oxfmt.config.ts': ['.oxfmtrc.json', '.oxfmtrc.jsonc'],
    'knip.jsonc': ['knip.json', 'knip.ts', 'knip.js', 'knip.config.ts', 'knip.config.js', '.knip.json', '.knip.jsonc'],
  },
  devPackages: ['@types/node', 'vitest'],
  configure,
  tsconfig: { types: ['node'] },
};
