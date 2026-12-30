import type { Rule } from '../../../core/types';
import { isInOneOf } from './places';
import { withoutComments } from './words';

const linesOf = (finds: Rule['finds'], source: string, file: string): number[] =>
  finds instanceof RegExp
    ? withoutComments(source)
        .split('\n')
        .flatMap((line, index) => [...line.matchAll(new RegExp(finds, `g${finds.flags.replace('g', '')}`))].map(() => index + 1))
    : finds(source, file);

/** What a project's own rule finds: each line that breaks it, and each entry of its `still` list that can shrink. */
export const ruleBreaks = ({ name, why, covers, except = {}, finds, still = {} }: Rule, files: string[], read: (file: string) => string | null): string[] => {
  const covered = files.filter((file) => (!covers || isInOneOf(covers, file)) && !isInOneOf(Object.keys(except), file));
  const over = covered.flatMap((file) => {
    const lines = linesOf(finds, read(file) ?? '', file);
    return lines.length > (still[file] ?? 0) ? lines.map((line) => `${file}:${line}: ${name}\n  ${why}`) : [];
  });
  const shrunk = Object.entries(still).flatMap(([file, allowed]) => {
    const source = read(file);
    const found = source === null ? 0 : linesOf(finds, source, file).length;
    return found < allowed ? [`${file}: ${name}\n  it breaks this ${found} times now, so lower the ${allowed} under \`still\``] : [];
  });
  return [...over, ...shrunk];
};
