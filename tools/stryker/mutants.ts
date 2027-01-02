import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fieldsOf } from '../../engine/json';
import type { Finding, Span } from '../../engine/types';

interface Place {
  line: number;
  column: number;
}
interface Mutant {
  fileName: string;
  status: string;
  replacement?: string;
  location: { start: Place; end: Place };
}

const isMutant = (value: unknown): value is Mutant => {
  const { fileName, status, location } = fieldsOf(value);
  return typeof fileName === 'string' && typeof status === 'string' && fieldsOf(location).end !== undefined;
};

/** As many of the lines, each of which has room for about one bug, as there is time for, spread over all of them. */
export const sampled = (spans: Span[], most: number): Span[] => {
  const lines = spans.flatMap(({ file, from, to }) => Array.from({ length: to - from + 1 }, (_, index) => ({ file, from: from + index, to: from + index })));
  if (lines.length <= most) {
    return spans;
  }
  return lines.filter((_, index) => Math.floor((index * most) / lines.length) !== Math.floor(((index - 1) * most) / lines.length));
};

const GLOB = /[?*[\]{}]/;

/** What Stryker is to change: lines of a file, or all of one whose name it would read as a pattern, such as `[id].ts`. */
export const patternsFor = (spans: Span[]): string[] => [
  ...new Set(spans.map(({ file, from, to }) => (GLOB.test(file) ? file.replaceAll(/[?*()[\]]/g, '[$&]') : `${file}:${from}-${to}`))),
];

const shortened = (text: string): string => {
  const one = text.replaceAll(/\s+/g, ' ').trim();
  return one.length > 70 ? `${one.slice(0, 69)}…` : one;
};

/** What the code said where the bug was put. */
const textAt = (source: string, { start, end }: Mutant['location']): string => {
  const lines = source.split('\n').slice(start.line - 1, end.line);
  const last = lines.length - 1;
  return lines.map((line, index) => line.slice(index === 0 ? start.column - 1 : 0, index === last ? end.column - 1 : undefined)).join('\n');
};

/** The bugs that were tried, each of which Stryker writes to a file of its own. The last may be cut off when it was stopped. */
const triedIn = (events: string): Mutant[] => {
  const files = existsSync(events) ? readdirSync(events).filter((name) => name.endsWith('-onMutantTested.json')) : [];
  return files.flatMap((name) => {
    try {
      const tried: unknown = JSON.parse(readFileSync(join(events, name), 'utf8'));
      return isMutant(tried) ? [tried] : [];
    } catch (error) {
      // Stryker was stopped while it wrote this one, so nothing is known of it.
      if (error instanceof SyntaxError) {
        return [];
      }
      throw error;
    }
  });
};

/** How many bugs were tried in these lines, how many ran out of time, which a busy computer does too, and those no test noticed: one for a line, since a second there says nothing new. */
export const readMutants = (
  events: string,
  { copy, root, spans }: { copy: string; root: string; spans: Span[] },
): { tried: number; unknown: number; unnoticed: Finding[] } => {
  const all = triedIn(events).map((mutant) => ({ ...mutant, file: relative(copy, mutant.fileName), line: mutant.location.start.line }));
  const own = all.filter(({ file, line }) => spans.some((span) => span.file === file && span.from <= line && line <= span.to));
  const alive = own.filter(({ status }) => status === 'Survived' || status === 'NoCoverage');
  const byPlace = new Map(alive.map((mutant) => [`${mutant.file}:${mutant.line}`, mutant]));
  const unnoticed = [...byPlace.values()]
    .toSorted((one, two) => one.file.localeCompare(two.file) || one.line - two.line)
    .map(({ file, line, location, replacement = '' }) => {
      const was = textAt(readFileSync(join(root, file), 'utf8'), location);
      return { file, line, says: `no test failed with \`${shortened(replacement)}\` instead of \`${shortened(was)}\`` };
    });
  const unknown = own.filter(({ status }) => status === 'Timeout').length;
  return { tried: own.length - unknown, unknown, unnoticed };
};
