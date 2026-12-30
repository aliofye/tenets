import { lint } from '../../checks';
import type { Tenet } from '../../engine/types';

/** What keeps a name meaning one thing. */
export const flowTenets: Tenet[] = [
  {
    id: 'typescript/a-name-means-one-thing',
    says: 'A name means one thing for as long as it is there',
    why: 'Whoever reads the line has otherwise to work out which one, and when',
    how: 'Give the new value a name of its own, and define it before its use',
    check: lint({
      'no-param-reassign': 'error',
      'no-shadow': 'error',
      'no-loop-func': 'error',
      'no-var': 'error',
      // A const is not hoisted: one used above its definition throws, even from a callback that runs later.
      'no-use-before-define': ['error', { functions: true, classes: true, variables: true }],
    }),
    example: {
      'names.ts': `declare const step: (value: unknown) => number;

export const changesInput = (value: number) => {
  value = 2; // ✗
  return step(value);
};

export const hides = () => {
  const step = 1; // ✗ the one above, by the same name
  return step;
};

export const late = () => {
  let turn = 0;
  while (turn < 3) {
    step(() => turn); // ✗ all of them see the last
    turn += 1;
  }
};

export const early = later; // ✗ throws
export const later = 1;
var older = 1; // ✗
export const uses = older;
`,
    },
  },
];
