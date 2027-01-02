import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { countsOf, fieldsIn } from './json';
import type { Finding } from './types';

/**
 * What a project already broke when it took a tenet on: how often, by tenet and file. A count may only go down, so new code
 * keeps the tenet from the first day, and old code gets there bit by bit.
 */
export type Baseline = Record<string, Record<string, number>>;

/** The file it is kept in, which only Tenets writes. */
export const BASELINE = 'tenets.baseline.json';

export const readBaseline = (root: string): Baseline | null => {
  const file = join(root, BASELINE);
  if (!existsSync(file)) {
    return null;
  }
  return Object.fromEntries(Object.entries(fieldsIn(readFileSync(file, 'utf8'))).map(([id, files]) => [id, countsOf(files)]));
};

const inOrder = <Value>(record: Record<string, Value>): Record<string, Value> =>
  Object.fromEntries(Object.entries(record).toSorted(([one], [two]) => (one < two ? -1 : 1)));

export const writeBaseline = (root: string, baseline: Baseline) => {
  writeFileSync(join(root, BASELINE), `${JSON.stringify(inOrder(baseline), null, 2)}\n`);
};

/** How often each file breaks a tenet. */
const counted = (findings: Finding[]): Record<string, number> => {
  const files = findings.flatMap(({ file }) => (file === undefined ? [] : [file]));
  return inOrder(Object.fromEntries([...new Set(files)].map((file) => [file, files.filter((one) => one === file).length])));
};

/** What is left once a tenet's old breaks are let past: each file that broke it more often, and each count that can go down. When only a part was looked at, a lower count says nothing. */
export const beyond = (findings: Finding[], allowed: Record<string, number> = {}, isPart = false): Finding[] => {
  const now = counted(findings);
  const over = findings.filter(({ file }) => file === undefined || (now[file] ?? 0) > (allowed[file] ?? 0));
  const better = isPart ? [] : Object.entries(allowed).filter(([file, count]) => (now[file] ?? 0) < count);
  return [
    ...over,
    ...better.map(([file, count]) => ({ file, says: `breaks it ${now[file] ?? 0} times now, not ${count}: \`tenets baseline\` keeps it that way` })),
  ];
};

/** The baseline with every count that went down lowered, and what is asked for (all of it, the first time) written anew. */
export const nextBaseline = (before: Baseline | null, found: Record<string, Finding[]>, asked: string[]): Baseline => {
  const entries = Object.entries(found).map(([id, findings]) => {
    const now = counted(findings);
    if (before === null || asked.includes(id)) {
      return [id, now] as const;
    }
    const kept = Object.entries(before[id] ?? {}).map(([file, count]) => [file, Math.min(count, now[file] ?? 0)] as const);
    return [id, Object.fromEntries(kept.filter(([, count]) => count > 0))] as const;
  });
  return Object.fromEntries(entries.filter(([, files]) => Object.keys(files).length > 0));
};
