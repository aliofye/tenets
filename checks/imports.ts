import { fileIn, targetIn } from '../engine/places';
import type { Check, Place, Repo } from '../engine/types';
import { type Import, importsIn } from './readImports';

export type ImportRule = {
  /** The modules it is about. */
  from: Place[];
  /** Those among them it isn't about. */
  outside?: Place[];
  /** What they never import. */
  never?: Place[];
  /** What of that they may import all the same. */
  but?: Place[];
  /** All they may import, in place of `never`. */
  only?: Place[];
  /** Only these values of it, when the rest is free to take. `use*` stands for every name that starts so. */
  taking?: string[];
  /** Where types may come from all the same, or `true` for anywhere. */
  butTypes?: Place[] | true;
};

const named = (names: string[]): ((value: string) => boolean) => {
  const all = new RegExp(`^(?:${names.map((name) => name.replaceAll('*', '.*')).join('|')})$`);
  return (value) => value === '*' || all.test(value);
};

/** Whether an import is one the rule stops. */
const stopper = ({ where }: Repo, { never, but, only, taking, butTypes }: ImportRule): ((found: Import) => boolean) => {
  const isNever = targetIn(where(never ?? []));
  const isAllowed = targetIn(where([...(only ?? []), ...(but ?? [])]));
  const isTypes = butTypes === true ? () => true : targetIn(where(butTypes ?? []));
  const isTaken = taking ? named(taking) : undefined;
  return ({ target, values }) => {
    if (isAllowed(target) || (!only && !isNever(target))) return false;
    if (values.length === 0 && isTypes(target)) return false;
    return !isTaken || values.some(isTaken);
  };
};

/** Some modules never import others. */
export const imports = (rule: ImportRule): Check => ({
  finds: (repo) => {
    const [isFrom, isOutside] = [fileIn(repo.where(rule.from)), fileIn(repo.where(rule.outside ?? []))];
    const stops = stopper(repo, rule);
    return repo.modules
      .filter((file) => isFrom(file) && !isOutside(file))
      .flatMap((file) =>
        importsIn(repo, file)
          .filter(stops)
          .map(({ target, line, typeOnly }) => ({ file, line, says: `imports ${target}${typeOnly ? ' (types)' : ''}` })),
      );
  },
});

/** A folder of code for more than one part of the project: a module only one part uses belongs to that part. */
export const sharedBy = ({ folder, parts }: { folder: Place; parts: Place[] }): Check => ({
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
