import { expect, it } from 'vitest';
import { isOver, lineOf, pageMeasures } from './budgets';

const chrome = { leftovers: { what: 'elements left by a visit', most: 5 }, memoryMost: 60 };
const measured = { loadKb: 1000, memoryMb: 20.4, idleCpu: 0, keptPerVisit: 12 };

it("holds a page to its own budget, and to Tenets' where it has none", () => {
  expect(pageMeasures({ name: 'Home' }, measured, chrome).map(isOver)).toEqual([false, false, false, true]);
  expect(pageMeasures({ name: 'Home', most: { loadKb: 999, keptPerVisit: 12 } }, measured, chrome).map(isOver)).toEqual([true, false, false, false]);
});

it('says each measure beside the most it may be', () => {
  expect(pageMeasures({ name: 'Home' }, measured, chrome).map(lineOf)[3]).toMatch(/^✗ Home: elements left by a visit +12 {2}of 5$/);
});
