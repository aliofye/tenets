import { SLOW_TEST, SLOW_TEST_RUN } from '../engine/types';
import type { Finding } from '../engine/types';

/** A test that takes longer, in seconds, is named. */
const LONG = 1;
/** The files named when they take longer. */
const SHOWN = 10;

const ENTITIES: Record<string, string> = { '&lt;': '<', '&gt;': '>', '&quot;': '"', '&apos;': "'", '&amp;': '&' };
const plain = (text: string): string => text.replaceAll(/&(?:lt|gt|quot|apos|amp);/g, (entity) => ENTITIES[entity] ?? entity);

const attribute = (said: string, name: string): string => plain(new RegExp(`(?:^| )${name}="([^"]*)"`).exec(said)?.[1] ?? '');

interface Test {
  took: number;
  file: string;
  line: number;
  name: string;
}

/** Each test in a report in JUnit's format. Bun names its file and line, and Vitest gives the file as its class. */
const testsIn = (report: string): Test[] =>
  [...report.matchAll(/<testcase (?<said>[^>]*)>/g)].map(([, said = '']) => ({
    took: Number(attribute(said, 'time')),
    file: attribute(said, 'file') || attribute(said, 'classname'),
    line: Number(attribute(said, 'line')),
    name: attribute(said, 'name'),
  }));

/** The files with a test that ran. */
export const testFilesIn = (report: string): string[] => [...new Set(testsIn(report).map(({ file }) => file))];

/** The tests that took too long, the slowest first. */
export const slowIn = (report: string): Finding[] =>
  testsIn(report)
    .filter(({ took }) => took > LONG)
    .toSorted((one, two) => two.took - one.took)
    .map(({ took, file, line, name }) => ({ file, ...(line > 0 && { line }), says: `takes ${took.toFixed(1)}s: ${name}`, rule: SLOW_TEST, isWide: true }));

/** How long each file took, with what it sets up, the slowest first. The suite of a whole file is named after it. */
const filesIn = (report: string): { file: string; took: number }[] =>
  [...report.matchAll(/<testsuite (?<said>[^>]*)>/g)]
    .map(([, said = '']) => ({ name: attribute(said, 'name'), file: attribute(said, 'file'), took: Number(attribute(said, 'time')) }))
    .filter(({ name, file }) => file === '' || name === file)
    .map(({ name, took }) => ({ file: name, took }))
    .toSorted((one, two) => two.took - one.took);

/** A computer of CI is slower than the one the tests are written on, so there nobody judges how long they take. */
const isCI = (): boolean => !['', '0', 'false'].includes(process.env.CI ?? '');

/** That all of them took too long, and the files to begin with. */
export const slowRun = (seconds: number, limit: number, report: string): Finding[] => {
  if (seconds <= limit || isCI()) {
    return [];
  }
  const slowest = filesIn(report)
    .slice(0, SHOWN)
    .map(({ file, took }) => `\n  ${took.toFixed(1)}s  ${file}`);
  return [{ says: `took ${seconds.toFixed(1)}s. The slowest files:${slowest.join('')}`, rule: SLOW_TEST_RUN, seconds }];
};
