import { expect, it } from 'bun:test';
import { holds } from './packs';

it('finds a text by its words, in any order and any case', () => {
  expect(holds('typescript/no-floating-promises No floating promises', 'Promises no')).toBe(true);
});

it('does not find a text that lacks one of the words', () => {
  expect(holds('No floating promises', 'promises cycles')).toBe(false);
});
