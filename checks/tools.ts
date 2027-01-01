import { fileIn } from '../engine/paths';
import { runTool } from '../engine/runTool';
import { type Check, type Job, type LintRules, SLOW_TEST, SLOW_TEST_RUN, STRICTER } from '../engine/types';

/** The linter finds no break of these rules. */
export const lint = (rules: Record<string, unknown>, more: Omit<LintRules, 'rules'> = {}): Check => ({
  lint: { rules, ...more },
  ...(more.files && { files: more.files }),
  finds: async (repo) => {
    // Another tenet may hold other files to the same rule.
    const [isMatch, isIgnored] = [fileIn(repo.where(more.files ?? ['.'])), fileIn(repo.where(more.ignores ?? []))];
    const found = await repo.ask('lint');
    return found.filter(({ rule, file }) => rule !== undefined && rule in rules && (file === undefined || (isMatch(file) && !isIgnored(file))));
  },
});

/** The linter finds nothing else: what it is sure of by itself, and the project's own rules. */
export const lintRest = (): Check => ({ finds: async (repo) => (await repo.ask('lint')).filter(({ rule }) => rule === undefined) });

const ELSEWHERE = new Set<string | undefined>([SLOW_TEST, SLOW_TEST_RUN, STRICTER]);

/** The tool for a job finds nothing wrong. How long tests take is for `slowTests` and `slowTestRun`, and what only strict settings find for `strictTypes`. */
export const tool = (job: Job, more: { slow?: boolean } = {}): Check => ({
  ...more,
  job,
  finds: async (repo) => (await repo.ask(job)).filter(({ rule }) => !ELSEWHERE.has(rule)),
});

/** The types hold by strict settings too, whatever the project's own say. */
export const strictTypes = (): Check => ({
  job: 'types',
  finds: async (repo) => (await Promise.all([repo.ask('types'), repo.ask('lint')])).flat().filter(({ rule }) => rule === STRICTER),
});

/** No test takes longer than the tool for tests lets one. */
export const slowTests = (): Check => ({
  slow: true,
  job: 'test',
  finds: async (repo) => (await repo.ask('test')).filter(({ rule }) => rule === SLOW_TEST),
});

/** All the tests together take no longer than this. */
export const slowTestRun = (maxSeconds: number): Check => ({
  maxSeconds,
  slow: true,
  job: 'test',
  finds: async (repo) => {
    const runs = (await repo.ask('test')).filter(({ rule, seconds = 0 }) => rule === SLOW_TEST_RUN && seconds > maxSeconds);
    return runs.map((run) => ({ ...run, says: `they may take ${maxSeconds}s, and ${run.says}` }));
  },
});

/** The tests notice when the code that changed is broken on purpose. Only a review asks, since it runs them over and over. */
export const mutants = (): Check => ({ onReview: true, job: 'mutation', finds: async (repo) => repo.ask('mutation') });

/** A command works. What it says is shown when it fails. */
export const command = (words: string[], more: { slow?: boolean } = {}): Check => ({
  ...more,
  finds: async ({ root }) => {
    const { ok, said } = await runTool(words, root);
    return ok ? [] : [{ says: said }];
  },
});
