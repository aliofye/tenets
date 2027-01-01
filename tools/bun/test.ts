import { checksOf } from '../../engine/check';
import { runTool } from '../../engine/runTool';
import { type Finding, SLOW_TEST, SLOW_TEST_RUN, type Tenet, type Tool } from '../../engine/types';
import { affectedSince, runTests } from './affected';

/** Each file in a global of its own, and its tests in any order, so none leans on what another left behind. A failure names the seed that brings its order back. */
const RUN = ['test', '--parallel', '--randomize'];

/** A test that takes longer, in seconds, is named. */
const LONG = 1;
/** The files named when they take longer. */
const SHOWN = 10;

const ENTITIES: Record<string, string> = { '&lt;': '<', '&gt;': '>', '&quot;': '"', '&apos;': "'", '&amp;': '&' };
const plain = (text: string): string => text.replace(/&(?:lt|gt|quot|apos|amp);/g, (entity) => ENTITIES[entity] ?? entity);

const attribute = (said: string, name: string): string => plain(new RegExp(`(?:^| )${name}="([^"]*)"`).exec(said)?.[1] ?? '');

/** The tests that took too long, the slowest first, from what Bun writes in JUnit's format. */
const slowIn = (report: string): Finding[] =>
  [...report.matchAll(/<testcase ([^>]*)>/g)]
    .map(([, said = '']) => ({
      took: Number(attribute(said, 'time')),
      file: attribute(said, 'file'),
      line: Number(attribute(said, 'line')),
      name: attribute(said, 'name'),
    }))
    .filter(({ took }) => took > LONG)
    .toSorted((one, two) => two.took - one.took)
    .map(({ took, file, line, name }) => ({ file, line, says: `takes ${took.toFixed(1)}s: ${name}`, rule: SLOW_TEST }));

/** The lowest limit a tenet sets for all of them together. */
const limitIn = (tenets: Tenet[]): number => Math.min(...tenets.flatMap(checksOf).map(({ maxSeconds = Infinity }) => maxSeconds));

/** How long each file took, with what it sets up, the slowest first. Bun names the suite of a whole file after it. */
const filesIn = (report: string): { file: string; took: number }[] =>
  [...report.matchAll(/<testsuite ([^>]*)>/g)]
    .map(([, said = '']) => ({ name: attribute(said, 'name'), file: attribute(said, 'file'), took: Number(attribute(said, 'time')) }))
    .filter(({ name, file }) => name === file)
    .toSorted((one, two) => two.took - one.took);

/** A computer of CI is slower than the one the tests are written on, so there nobody judges how long they take. */
const isCI = (): boolean => !['', '0', 'false'].includes(Bun.env['CI'] ?? '');

/** That all of them took too long, and the files to begin with. */
const slowRun = (seconds: number, limit: number, report: string): Finding[] => {
  if (seconds <= limit || isCI()) return [];
  const slowest = filesIn(report)
    .slice(0, SHOWN)
    .map(({ file, took }) => `\n  ${took.toFixed(1)}s  ${file}`);
  return [{ says: `took ${seconds.toFixed(1)}s. The slowest files:${slowest.join('')}`, rule: SLOW_TEST_RUN, seconds }];
};

/** For a commit, only the test files that import what changed since the last one. The first has none to compare with. */
const affected = async (root: string): Promise<string[]> =>
  (await runTool(['git', 'rev-parse', '--verify', '-q', 'HEAD'], root)).ok ? ['--changed=HEAD'] : [];

export const test: Tool = {
  name: 'bun test',
  job: 'test',
  packages: ['@types/bun'],
  scripts: { test: `bun ${RUN.join(' ')}` },
  incremental: true,
  affectedSince,
  finds: async ({ repo: { root }, onlyAffected, tenets }) => {
    const narrowed = onlyAffected ? await affected(root) : [];
    const { ok, said, seconds, report } = await runTests([...RUN.slice(1), ...narrowed], root);
    const slow = [...slowIn(report), ...slowRun(seconds, limitIn(tenets), report)];
    return ok ? slow : [{ says: said }, ...slow];
  },
};
