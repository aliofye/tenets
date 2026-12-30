import type { Base } from '../../core/types';

/** Under Bun, not Node, so that a test has what the app has. */
const RUN = ['bun', '--bun', 'vitest', 'run'];

export const vitest: Base = {
  name: 'vitest',
  about: 'Runs the tests',
  job: 'tests',
  folder: import.meta.dirname,
  tools: ['vitest'],
  guards: () => [{ name: 'Tests', keeps: 'The project still does what it did', command: [...RUN, '--passWithNoTests'], slow: true }],
  scripts: { test: RUN.join(' ') },
  devPackages: ['vitest'],
};
