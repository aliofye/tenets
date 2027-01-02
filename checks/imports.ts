import { fileIn, targetIn } from '../engine/paths';
import type { Check, FilePattern, Repo, Where } from '../engine/types';
import { importsIn } from './readImports';
import type { Import } from './readImports';

/** What modules may import, in the words of ESLint's `no-restricted-imports`. */
export interface ImportRule {
  /** The modules it is about: all of them when not said, so `ignores` then names the only ones that may. */
  files?: Where;
  /** Those among them it isn't about. */
  ignores?: FilePattern[];
  /** What they never import. */
  disallow?: FilePattern[];
  /** What of that they may import all the same or, without `disallow`, all they may import. */
  allow?: FilePattern[];
  /** Only these names of what is disallowed, when the rest is free to take. `use*` stands for every name that starts so. */
  importNames?: string[];
  /** What types may come from all the same, or `true` for anything. */
  allowTypeImports?: FilePattern[] | true;
}

const named = (names: string[]): ((value: string) => boolean) => {
  const all = new RegExp(`^(?:${names.map((name) => name.replaceAll('$', String.raw`\$`).replaceAll('*', '.*')).join('|')})$`);
  return (value) => value === '*' || all.test(value);
};

/** Whether an import is one the rule stops. */
const stopper = ({ where }: Repo, { disallow, allow = [], importNames, allowTypeImports }: ImportRule): ((found: Import) => boolean) => {
  const isDisallowed = disallow === undefined ? () => true : targetIn(where(disallow));
  const isAllowed = targetIn(where(allow));
  const isTypes = allowTypeImports === true ? () => true : targetIn(where(allowTypeImports ?? []));
  const isTaken = importNames ? named(importNames) : undefined;
  return ({ target, values }) => {
    if (isAllowed(target) || !isDisallowed(target)) {
      return false;
    }
    if (values.length === 0 && isTypes(target)) {
      return false;
    }
    return !isTaken || values.some(isTaken);
  };
};

/** Some modules never import others. */
export const imports = (rule: ImportRule): Check => ({
  ...(rule.files && { files: rule.files }),
  finds: (repo) => {
    const [isMatch, isIgnored] = [fileIn(repo.where(rule.files ?? ['.'])), fileIn(repo.where(rule.ignores ?? []))];
    const stops = stopper(repo, rule);
    return repo.modules
      .filter((file) => isMatch(file) && !isIgnored(file))
      .flatMap((file) =>
        importsIn(repo, file)
          .filter(stops)
          .map(({ target, line, typeOnly }) => ({ file, line, says: `imports ${target}${typeOnly ? ' (types)' : ''}` })),
      );
  },
});

/** A module by how it is imported: `shared/list` for `shared/list/index.ts` too. */
const importedAs = (file: string): string => file.replace(/\.[cm]?[jt]sx?$/, '').replace(/\/index$/, '');

/** What a part of the project reaches in a folder, also by way of another module in it. */
const reachedFrom = (repo: Repo, isStart: (file: string) => boolean, isThrough: (file: string) => boolean): Set<string> => {
  const through = new Map(repo.modules.filter(isThrough).map((file) => [importedAs(file), file]));
  const targetsOf = (file: string) => importsIn(repo, file).map(({ target }) => importedAs(target));
  const reached = new Set(repo.modules.filter(isStart).flatMap(targetsOf));
  // A set is walked to its end, those added on the way too.
  for (const target of reached) {
    const file = through.get(target);
    if (file !== undefined) {
      for (const next of targetsOf(file)) {
        reached.add(next);
      }
    }
  }
  return reached;
};

/** A folder of code for more than one part of the project: a module only one part uses belongs to that part. */
export const sharedBy = ({ folder, parts }: { folder: FilePattern; parts: FilePattern[] }): Check => ({
  finds: (repo) => {
    const isShared = fileIn(repo.where([folder]));
    const inPart = parts.map((part) => fileIn(repo.where([part]))).filter((isIn) => repo.modules.some(isIn));
    if (inPart.length < 2) {
      return [];
    }
    const reachedBy = inPart.map((isIn) => reachedFrom(repo, isIn, isShared));
    return repo.modules
      .filter(isShared)
      .filter((file) => reachedBy.filter((targets) => targets.has(importedAs(file))).length < 2)
      .map((file) => ({ file, says: 'fewer than two parts of the project use it' }));
  },
});
