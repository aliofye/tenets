import { lint } from '../../checks';
import type { Tenet } from '../../engine/types';
import { eslint, typescriptEslint } from '../sources';

/** What keeps a variable from changing, or being read, when nobody expects it. */
export const flowTenets: Tenet[] = [
  {
    id: 'typescript/prefer-const',
    says: 'A variable that never changes is `const`, and none is `var`',
    why: 'Whoever reads it then knows it stays what it is. A `var` is seen outside its block, and a function made in a loop sees only the last value',
    source: [eslint('prefer-const'), eslint('no-var'), eslint('no-loop-func')],
    check: lint({ 'prefer-const': 'error', 'no-var': 'error', 'no-loop-func': 'error' }),
    example: {
      'variables.ts': `declare const step: (value: unknown) => number;

let never = 1; // ✗
var older = 1; // ✗
export const uses = [never, older];

export const late = () => {
  let turn = 0;
  while (turn < 3) {
    step(() => turn); // ✗ all of them see the last
    turn += 1;
  }
};
`,
    },
  },
  {
    id: 'typescript/no-param-mutation',
    says: 'A function never changes a value it was given',
    why: 'Whoever called still holds it, and nothing where they call says that it is now something else',
    how: 'Return a new value: `[...orders, order]`, `{ ...order, total }`, `orders.toSorted()`. What the function made itself it may change, and so it may an answer on its way out, an element of the page or a draft',
    source: eslint('no-param-reassign'),
    check: lint({ 'tenets/no-param-mutation': 'error' }, { ignoreTests: true }),
    review: { changes: /\.(?:set|add|delete|push|sort|splice)\(|[\w\])]\.\w+\s*[-+*]?=[^=>]/ },
    example: {
      'orders.ts': `type Order = { total: number; lines: number[] };

export const discount = (order: Order): void => {
  order.total = 0; // ✗
  order.lines.push(-1); // ✗
};
export const discounted = (order: Order): Order => ({ ...order, total: 0 });
export const totals = (orders: Order[]): number[] => {
  const all: number[] = [];
  for (const { total } of orders) all.push(total);
  return all;
};
`,
    },
  },
  {
    id: 'typescript/no-use-before-define',
    says: 'No variable or class is used before it is defined',
    why: 'It throws as the module loads. One used inside a function that runs later is fine, so a helper can sit below what calls it',
    source: typescriptEslint('no-use-before-define'),
    check: lint({ 'no-use-before-define': ['error', { functions: false, classes: false, variables: false }] }),
    example: {
      'early.ts': `export const early = later; // ✗ throws
export const later = 1;
export const main = (): number => helper();
const helper = (): number => 1;
`,
    },
  },
  {
    id: 'typescript/method-signature-style',
    says: 'A type gives a method as a property: `save: (value: string) => void`',
    why: 'TypeScript checks the parameters of a property strictly, and those of a method loosely, so a wrong one passes',
    source: typescriptEslint('method-signature-style'),
    check: lint({ 'typescript/method-signature-style': ['error', 'property'] }),
    example: { 'store.ts': 'export type Store = { save(value: string): void }; // ✗\nexport type Kept = { save: (value: string) => void };\n' },
  },
];
