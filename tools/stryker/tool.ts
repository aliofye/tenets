import { mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { runTool } from '../../engine/runTool';
import { runtime } from '../../engine/runtime';
import type { AffectedTests, Finding, Project, Repo, Span, Tool } from '../../engine/types';
import { copyOf } from './copyOf';
import { patternsFor, readMutants, sampled } from './mutants';

/** Kinds that tell little of a test: another text, an empty object, or one `?.` less. */
const QUIET = ['StringLiteral', 'ObjectLiteral', 'ArrayDeclaration', 'OptionalChaining', 'Regex'];

const SIGNALS = ['SIGINT', 'SIGTERM', 'SIGHUP'] as const;

/** A signal that comes when the time is up, or when someone stops Tenets: what was started must not outlive it, nor the copy. */
const deadline = (seconds: number): { stop: AbortSignal; done: () => void } => {
  const person = new AbortController();
  const end = (name: NodeJS.Signals) => {
    person.abort(name);
  };
  for (const name of SIGNALS) {
    process.once(name, end);
  }
  const done = () => {
    for (const name of SIGNALS) {
      process.off(name, end);
    }
    // All is cleared away, so Tenets now ends as it would have without this.
    const name = SIGNALS.find((signal) => signal === person.signal.reason);
    if (name) {
      process.kill(process.pid, name);
    }
  };
  return { stop: AbortSignal.any([AbortSignal.timeout(seconds * 1000), person.signal]), done };
};

const settingsFor = (folder: string, more: { command: string; mutate: string[]; concurrency: number; timeoutMS: number }): string => {
  const file = join(folder, 'stryker.json');
  const { command, ...rest } = more;
  const config = {
    ...rest,
    testRunner: 'command',
    commandRunner: { command },
    mutator: { excludedMutations: QUIET },
    reporters: ['event-recorder'],
    eventReporter: { baseDir: join(folder, 'events') },
    tempDirName: join(folder, 'originals'),
    // The folder it works in is a copy already.
    inPlace: true,
    allowEmpty: true,
  };
  writeFileSync(file, JSON.stringify(config));
  return file;
};

/** How many runs of the tests go side by side: one, when two get in each other's way, as over a port. A clash would pass for a bug that was noticed. */
const workersFor = async ({ command, workers }: { command: string; workers: number }, copy: string, stop: AbortSignal): Promise<number> => {
  const run = async () => runTool(['sh', '-c', command], copy, stop);
  const both = await Promise.all([run(), run()]);
  if (both.every(({ ok }) => ok)) {
    return workers;
  }
  const { ok, said } = await run();
  if (!ok && !stop.aborted) {
    throw new Error(`The tests fail in a copy of the project, so nothing was broken on purpose:\n${said.slice(-1500)}`);
  }
  return 1;
};

/** How much longer than on a quiet computer the tests may take, many runs side by side, before a bug counts as one that never ends. */
const patienceFor = (seconds: number): number => Math.ceil(2000 + seconds * 10_000);

interface Limits {
  seconds: number;
  workers: number;
}
interface Work {
  root: string;
  spans: Span[];
  tests: AffectedTests;
  limits: Limits;
}

/** Runs the tests against one small bug after another, in a copy of the project in `folder`. */
const mutate = async ({ root, spans, tests: { command, seconds }, limits }: Work, folder: string, stop: AbortSignal): Promise<Finding[]> => {
  const copy = await copyOf(root, join(folder, 'copy'), stop);
  const concurrency = await workersFor({ command, workers: limits.workers }, copy, stop);
  const some = sampled(spans, Math.max(1, Math.floor((limits.seconds * concurrency) / (seconds + 0.3))));
  const settings = settingsFor(folder, { command, mutate: patternsFor(some), concurrency, timeoutMS: patienceFor(seconds) });
  const { ok, said } = await runTool(['stryker', 'run', settings], copy, stop);
  if (!ok && !stop.aborted) {
    throw new Error(`Stryker did not finish, so nothing is known of the tests:\n${said.slice(-1500)}`);
  }
  const { tried, unnoticed, unknown } = readMutants(join(folder, 'events'), { copy, root, spans });
  const isPart = stop.aborted || some !== spans;
  const late = unknown > 0 ? [{ says: `${unknown} bugs ran out of time, so nothing is known of them` }] : [];
  return [...unnoticed, ...late, ...(isPart ? [{ says: `there was time for ${tried} bugs, in only a part of the change` }] : [])];
};

/** Whether a file has code that runs, and not only types. */
const isCode = ({ root }: Repo, file: string): boolean => {
  const { Transpiler } = runtime();
  const code = new Transpiler({ loader: file.endsWith('x') ? 'tsx' : 'ts' }).transformSync(readFileSync(join(root, file), 'utf8'));
  return code.replaceAll(/export \{\s*\};?/g, '').trim() !== '';
};

const spansIn = ({ repo, changed }: Project): Span[] => {
  const own = new Set(repo.modules);
  return (changed?.spans ?? []).filter(({ file }) => own.has(file) && !/\.d\.[cm]?ts$|\.config\./.test(file));
};

/** The bugs that no test of a change notices, as far as it gets in so many seconds, with so many runs of the tests side by side. */
export const strykerWithin = (limits: Limits): Tool => ({
  name: 'stryker',
  job: 'mutation',
  runs: ['@stryker-mutator/core'],
  finds: async (project) => {
    const { repo, changed, tools } = project;
    const spans = spansIn(project);
    if (changed === undefined || spans.length === 0) {
      return [];
    }
    const tool = tools.find(({ job }) => job === 'test');
    if (!tool?.affectedSince) {
      return [{ says: `${tool?.name ?? 'no tool for tests'} cannot say which tests a change affects, so nothing was tried` }];
    }
    const { stop, done } = deadline(limits.seconds);
    const folder = realpathSync(mkdtempSync(join(tmpdir(), 'tenets-mutants-')));
    try {
      const tests = await tool.affectedSince(repo.root, changed.base, stop);
      const files = [...new Set(spans.map(({ file }) => file))].filter((file) => isCode(repo, file));
      if (tests.files.length === 0) {
        return files.map((file) => ({ file, says: 'no test imports it' }));
      }
      return await mutate({ root: repo.root, spans, tests, limits }, folder, stop);
    } finally {
      rmSync(folder, { recursive: true, force: true });
      done();
    }
  },
});

export const stryker = strykerWithin({ seconds: 60, workers: Math.max(1, Math.floor(navigator.hardwareConcurrency / 2)) });
