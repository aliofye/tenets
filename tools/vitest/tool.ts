import { runTool } from '../../engine/runTool';
import type { Tool } from '../../engine/types';

/** Under Bun, not Node, so that a test has what the app has. */
const RUN = ['bun', '--bun', 'vitest', 'run'];

export const vitest: Tool = {
  name: 'vitest',
  job: 'test',
  packages: ['vitest'],
  scripts: { test: RUN.join(' ') },
  finds: async ({ repo }) => {
    const { ok, said } = await runTool([...RUN, '--passWithNoTests'], repo.root);
    return ok ? [] : [{ says: said }];
  },
};
