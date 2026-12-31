import { expect, it } from 'bun:test';
import { sharedState, untestedFixes } from './suite';

const commit = (subject: string, ...files: string[]) => ({ hash: 'abcdef0123456789', subject, files });

it('names a fix that changes code and no test', () => {
  expect(untestedFixes([commit('fix(cart): count twice', 'web/cart.ts')])).toEqual([{ says: 'abcdef012 "fix(cart): count twice" changes code, and no test' }]);
  expect(
    untestedFixes([commit('fix: count', 'web/cart.ts', 'web/cart.test.ts'), commit('fix: a typo', 'README.md'), commit('feat: a cart', 'web/cart.ts')]),
  ).toEqual([]);
});

it('finds what tests share, unless something sets it again for each', () => {
  expect(sharedState("let count = 0;\nit('adds', () => {\n  let own = 1;\n});", 'cart.test.ts')).toEqual([1]);
  expect(sharedState('let count = 0;\nbeforeEach(() => {\n  count = 0;\n});', 'cart.test.ts')).toEqual([]);
  expect(sharedState('let page;', 'test/page.ts')).toEqual([]);
});
