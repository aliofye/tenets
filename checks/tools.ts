import { fileIn } from '../engine/paths';
import { runTool } from '../engine/runTool';
import type { Check, Job, LintRules } from '../engine/types';

/** The linter finds no break of these rules. */
export const lint = (rules: Record<string, unknown>, more: Omit<LintRules, 'rules'> = {}): Check => ({
  lint: { rules, ...more },
  finds: async (repo) => {
    // Another tenet may hold other files to the same rule.
    const [isMatch, isIgnored] = [fileIn(repo.where(more.files ?? ['.'])), fileIn(repo.where(more.ignores ?? []))];
    const found = await repo.ask('lint');
    return found.filter(({ rule, file }) => rule !== undefined && rule in rules && (file === undefined || (isMatch(file) && !isIgnored(file))));
  },
});

/** The linter finds nothing else: what it is sure of by itself, and the project's own rules. */
export const lintRest = (): Check => ({ finds: async (repo) => (await repo.ask('lint')).filter(({ rule }) => rule === undefined) });

/** The tool for a job finds nothing. */
export const tool = (job: Job, more: { slow?: boolean } = {}): Check => ({ ...more, finds: (repo) => repo.ask(job) });

/** A command works. What it says is shown when it fails. */
export const command = (words: string[], more: { slow?: boolean } = {}): Check => ({
  ...more,
  finds: async ({ root }) => {
    const { ok, said } = await runTool(words, root);
    return ok ? [] : [{ says: said }];
  },
});
