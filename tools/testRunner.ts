import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { checksOf } from '../engine/check';
import { runTool } from '../engine/runTool';
import type { Tenet, Tool } from '../engine/types';
import { slowIn, slowRun, testFilesIn } from './junit';

/** What sets one program that runs tests apart from another. */
interface Runner {
  /** Runs the tests, or only those that import what changed since a commit, and writes a report in JUnit's format. None to run is no failure. */
  command: (asked: { report: string; since?: string; isAlone?: boolean }) => string[];
  /** Runs these files, and stops at the first test that fails. */
  only: (files: string[]) => string[];
  run?: typeof runTool;
}

interface Ran {
  ok: boolean;
  said: string;
  seconds: number;
  report: string;
}

const reported = async (command: (report: string) => string[], run: (command: string[]) => ReturnType<typeof runTool>): Promise<Ran> => {
  const folder = mkdtempSync(join(tmpdir(), 'tenets-tests-'));
  const file = join(folder, 'report.xml');
  try {
    const start = performance.now();
    const { ok, said } = await run(command(file));
    return { ok, said, seconds: (performance.now() - start) / 1000, report: existsSync(file) ? readFileSync(file, 'utf8') : '' };
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
};

/** The lowest limit a tenet sets for all of them together. */
const limitIn = (tenets: Tenet[]): number => Math.min(...tenets.flatMap(checksOf).map(({ maxSeconds = Infinity }) => maxSeconds));

/** A word as a shell takes it: as it is, whatever is in it. */
const quoted = (word: string): string => `'${word.replaceAll("'", `'\\''`)}'`;

/** The first commit has none before it to compare with, so then all of them run. */
const hasCommit = async (root: string): Promise<boolean> => {
  const { ok } = await runTool(['git', 'rev-parse', '--verify', '-q', 'HEAD'], root);
  return ok;
};

/** What a tool for tests does, by the program that runs them. */
export const testRunner = ({ command, only, run = runTool }: Runner): Pick<Tool, 'job' | 'incremental' | 'finds' | 'affectedSince'> => ({
  job: 'test',
  incremental: true,
  finds: async ({ repo: { root }, onlyAffected, tenets }) => {
    const since = onlyAffected && (await hasCommit(root)) ? { since: 'HEAD' } : {};
    const { ok, said, seconds, report } = await reported(
      (file) => command({ report: file, ...since }),
      async (words) => run(words, root),
    );
    const slow = [...slowIn(report), ...slowRun(seconds, limitIn(tenets), report)];
    return ok ? slow : [{ says: said }, ...slow];
  },
  affectedSince: async (root, since, stop) => {
    const { ok, said, seconds, report } = await reported(
      (file) => command({ report: file, since, isAlone: true }),
      async (words) => run(words, root, stop),
    );
    if (stop.aborted) {
      throw new Error('The tests of this change take longer than the time there is to try them out');
    }
    if (!ok) {
      throw new Error(`The tests have to pass before anything is broken on purpose:\n${said.slice(-1500)}`);
    }
    const files = testFilesIn(report);
    return { files, seconds, command: only(files).map(quoted).join(' ') };
  },
});
