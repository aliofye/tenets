import { countProblems } from '../../core/ratchet';
import { readRepoFile, repoFiles } from '../../core/repoFiles';
import type { NameRules, Project } from '../../core/types';
import { isModule } from '../typescript/checks/imports';

/** Whether the source exports a component: a PascalCase const or function, or a class (an error boundary has only that), by name or by default. */
export const exportsComponent = (source: string): boolean => /^export (default )?((const|function|class) )?[A-Z][a-z]\w*/m.test(source);

/** `.tsx` files, but for tests and the ones a tool or framework named, that export no component and so belong in `.ts`. */
export const tsxWithoutComponent = (rules: NameRules, files: string[], read: (file: string) => string): string[] =>
  files
    .filter((file) => file.endsWith('.tsx') && !file.endsWith('.test.tsx') && !rules.kebabCase?.test(file) && !rules.free?.test(file))
    .filter((file) => !exportsComponent(read(file)))
    .map((file) => `${file}: exports no component, so it should be .ts`);

/** How many callbacks that do nothing a component passes. */
export const emptyCallbacks = (source: string): number => (source.match(/=\{\(\) => \{\}\}/g) ?? []).length;

export const componentProblems = ({ config }: Project): string[] => {
  const why = 'make the prop optional instead of passing a callback that does nothing';
  const own = repoFiles(...(config.source ?? [])).filter((file) => isModule(file) && !config.generated?.test(file));
  return [
    ...tsxWithoutComponent(config.names ?? {}, repoFiles(), readRepoFile),
    ...countProblems({ why, covers: (file) => file.endsWith('.tsx'), count: emptyCallbacks, still: config.still?.emptyCallbacks ?? {} }, own),
  ];
};
