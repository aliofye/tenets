import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { runTool } from '../../engine/runTool';
import { type Finding, SLOW_TEST, type Tool } from '../../engine/types';
import { runBun } from './runBun';

/** Each file in a global of its own, and its tests in any order, so none leans on what another left behind. A failure names the seed that brings its order back. */
const RUN = ['test', '--parallel', '--randomize'];

/** A test that takes longer, in seconds, is named. */
const LONG = 1;

const ENTITIES: Record<string, string> = { '&lt;': '<', '&gt;': '>', '&quot;': '"', '&apos;': "'", '&amp;': '&' };
const plain = (text: string): string => text.replace(/&(?:lt|gt|quot|apos|amp);/g, (entity) => ENTITIES[entity] ?? entity);

/** The tests that took too long, the slowest first, from what Bun writes in JUnit's format. */
const slowIn = (report: string): Finding[] =>
  [...report.matchAll(/<testcase ([^>]*)>/g)]
    .map(([, said = '']) => {
      const the = (name: string) => plain(new RegExp(`(?:^| )${name}="([^"]*)"`).exec(said)?.[1] ?? '');
      return { took: Number(the('time')), file: the('file'), line: Number(the('line')), name: the('name') };
    })
    .filter(({ took }) => took > LONG)
    .toSorted((one, two) => two.took - one.took)
    .map(({ took, file, line, name }) => ({ file, line, says: `takes ${took.toFixed(1)}s: ${name}`, rule: SLOW_TEST }));

/** For a commit, only the test files that import what changed since the last one. The first has none to compare with. */
const affected = async (root: string): Promise<string[]> =>
  (await runTool(['git', 'rev-parse', '--verify', '-q', 'HEAD'], root)).ok ? ['--changed=HEAD'] : [];

export const test: Tool = {
  name: 'bun test',
  job: 'test',
  packages: ['@types/bun'],
  scripts: { test: `bun ${RUN.join(' ')}` },
  incremental: true,
  finds: async ({ repo: { root }, onlyAffected }) => {
    const folder = mkdtempSync(join(tmpdir(), 'tenets-tests-'));
    const report = join(folder, 'report.xml');
    try {
      const narrowed = onlyAffected ? await affected(root) : [];
      const { ok, said } = await runBun([...RUN, ...narrowed, '--pass-with-no-tests', '--reporter=junit', `--reporter-outfile=${report}`], root);
      // Without tests to run there is no report.
      const slow = existsSync(report) ? slowIn(readFileSync(report, 'utf8')) : [];
      return ok ? slow : [{ says: said }, ...slow];
    } finally {
      rmSync(folder, { recursive: true, force: true });
    }
  },
};
