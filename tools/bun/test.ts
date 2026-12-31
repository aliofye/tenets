import type { Tool } from '../../engine/types';
import { runBun } from './runBun';

/** Each file in a global of its own, and its tests in any order, so none leans on what another left behind. A failure names the seed that brings its order back. */
const RUN = ['test', '--parallel', '--randomize'];

export const test: Tool = {
  name: 'bun test',
  job: 'test',
  packages: ['@types/bun'],
  scripts: { test: `bun ${RUN.join(' ')}` },
  finds: async ({ repo }) => {
    const { ok, said } = await runBun([...RUN, '--pass-with-no-tests'], repo.root);
    return ok ? [] : [{ says: said }];
  },
};
