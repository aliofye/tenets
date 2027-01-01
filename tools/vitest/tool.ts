import type { Tool } from '../../engine/types';
import { testRunner } from '../testRunner';

/** For a project whose tests are Vitest's, by the settings it has for them: Bun cannot run those. */
export const vitest: Tool = {
  name: 'vitest',
  detects: { packages: ['vitest'] },
  scripts: { test: 'vitest run' },
  ...testRunner({
    command: ({ report, since }) => [
      'vitest',
      'run',
      '--passWithNoTests',
      '--reporter=default',
      '--reporter=junit',
      `--outputFile.junit=${report}`,
      ...(since === undefined ? [] : [`--changed=${since}`]),
    ],
    only: (files) => ['vitest', 'run', '--bail=1', ...files],
  }),
};
