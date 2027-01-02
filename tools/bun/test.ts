import type { Tool } from '../../engine/types';
import { testRunner } from '../testRunner';
import { runBun } from './runBun';

/** Each file in a global of its own, and its tests in any order, so none leans on what another left behind. A failure names the seed that brings its order back. */
const TOGETHER = ['--parallel', '--randomize'];

export const test: Tool = {
  name: 'bun test',
  packages: ['@types/bun'],
  scripts: { test: `bun test ${TOGETHER.join(' ')}` },
  ...testRunner({
    command: ({ report, since, isAlone = false }) => [
      'bun',
      'test',
      ...(isAlone ? [] : TOGETHER),
      ...(since === undefined ? [] : [`--changed=${since}`]),
      '--pass-with-no-tests',
      '--reporter=junit',
      `--reporter-outfile=${report}`,
    ],
    only: (files) => ['bun', 'test', '--bail', ...files.map((file) => `./${file}`)],
    run: async ([, ...args], root, stop) => runBun(args, root, stop),
  }),
};
