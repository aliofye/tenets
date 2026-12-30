import type { Tool } from '../../engine/types';
import { runBun } from './runBun';

/** Each file in a global of its own, so no test leans on what another left behind. */
const RUN = ['test', '--parallel'];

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
