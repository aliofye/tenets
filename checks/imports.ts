import { fileIn, targetIn } from '../engine/paths';
import type { Check, FilePattern, Repo } from '../engine/types';
import { type Import, importsIn } from './readImports';

/** What modules may import, in the words of ESLint's `no-restricted-imports`. */
export type ImportRule = {
  /** The modules it is about: all of them when not said, so `ignores` then names the only ones that may. */
  files?: FilePattern[];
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
};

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
    if (isAllowed(target) || !isDisallowed(target)) return false;
    if (values.length === 0 && isTypes(target)) return false;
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

/** A folder of code for more than one part of the project: a module only one part uses belongs to that part. */
export const sharedBy = ({ folder, parts }: { folder: FilePattern; parts: FilePattern[] }): Check => ({
  finds: (repo) => {
    const isShared = fileIn(repo.where([folder]));
    const inPart = parts.map((part) => fileIn(repo.where([part]))).filter((isIn) => repo.modules.some(isIn));
    if (inPart.length < 2) return [];
    const reachedBy = inPart.map(
      (isIn) => new Set(repo.modules.filter(isIn).flatMap((file) => importsIn(repo, file).map(({ target }) => target.replace(/\.[cm]?[jt]sx?$/, '')))),
    );
    return repo.modules
      .filter(isShared)
      .filter((file) => reachedBy.filter((targets) => targets.has(file.replace(/\.[cm]?[jt]sx?$/, ''))).length < 2)
      .map((file) => ({ file, says: 'fewer than two parts of the project use it' }));
  },
});
