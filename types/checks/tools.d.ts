import { type Check, type Job, type LintRules } from '../engine/types.js';
/** The linter finds no break of these rules. */
export declare const lint: (rules: Record<string, unknown>, more?: Omit<LintRules, 'rules'>) => Check;
/** The linter finds nothing else: what it is sure of by itself, and the project's own rules. */
export declare const lintRest: () => Check;
/** The tool for a job finds nothing wrong. How long tests take is for `slowTests` and `slowTestRun`, and what only strict settings find for `strictTypes`. */
export declare const tool: (job: Job, more?: {
    slow?: boolean;
}) => Check;
/** The types hold by strict settings too, whatever the project's own say. */
export declare const strictTypes: () => Check;
/** No test takes longer than the tool for tests lets one. */
export declare const slowTests: () => Check;
/** All the tests together take no longer than this. */
export declare const slowTestRun: (maxSeconds: number) => Check;
/** The tests notice when the code that changed is broken on purpose. Only a review asks, since it runs them over and over. */
export declare const mutants: () => Check;
/** A command works. What it says is shown when it fails. */
export declare const command: (words: string[], more?: {
    slow?: boolean;
}) => Check;
