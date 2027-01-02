import type { Pack, Repo } from '../../engine/types.js';
/** Whether a query that fails goes to an error boundary here, which shows it, so the place that uses it need not. */
export declare const queriesThrow: (repo: Repo) => boolean;
export declare const tanstackQuery: () => Pack;
