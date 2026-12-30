import type { PageBudget, PerfPage } from '../../core/types';
import type { Browser } from './browser';

/** One thing measured, beside the most it may be. */
export type Measure = { name: string; value: number; unit: string; most: number };

type Part = { key: keyof PageBudget; what: string; unit: string; usual: number };

/** What is measured of a page, and the most it may be when the project doesn't say: about what a sizeable app needs, so a new one starts well under. */
const partsIn = ({ memoryMost, leftovers }: Pick<Browser, 'leftovers' | 'memoryMost'>): Part[] => [
  { key: 'loadKb', what: 'scripts and styles', unit: 'KB', usual: 1000 },
  { key: 'memoryMb', what: 'memory', unit: 'MB', usual: memoryMost },
  { key: 'idleCpu', what: 'CPU, untouched', unit: '%', usual: 3 },
  { key: 'keptPerVisit', what: leftovers.what, unit: '', usual: leftovers.most },
];

export const pageMeasures = (
  { name, most = {} }: Pick<PerfPage, 'most' | 'name'>,
  measured: PageBudget,
  browser: Pick<Browser, 'leftovers' | 'memoryMost'>,
): Measure[] =>
  partsIn(browser).flatMap(({ key, what, unit, usual }) => {
    const value = measured[key];
    return value === undefined ? [] : [{ name: `${name}: ${what}`, value, unit, most: most[key] ?? usual }];
  });

const rounded = (value: number): string => (value < 10 ? value.toFixed(1) : value.toFixed(0));

export const isOver = ({ value, most }: Measure): boolean => value > most;

export const lineOf = (measure: Measure): string => {
  const { name, value, unit, most } = measure;
  return `${isOver(measure) ? '✗' : '✓'} ${name.padEnd(48)} ${`${rounded(value)} ${unit}`.trimEnd().padStart(9)}  of ${most} ${unit}`.trimEnd();
};
