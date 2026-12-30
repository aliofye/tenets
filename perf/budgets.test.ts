import { expect, it } from 'bun:test';
import { isOver, lineOf, pageMeasures } from './budgets';

const chrome = { leftovers: { what: 'elements left by a visit', most: 5 }, memoryLeftMost: 0.5 };
const measured = { readyMs: 300, loadKb: 1000, idleCpu: 0, mbPerVisit: 0.6, keptPerVisit: 12 };

it("holds a page to its own budget, and to Tenets' where it has none", () => {
  expect(pageMeasures({ name: 'Home' }, measured, chrome).map(isOver)).toEqual([false, false, false, true, true]);
  expect(pageMeasures({ name: 'Home', most: { loadKb: 999, mbPerVisit: 1, keptPerVisit: 12 } }, measured, chrome).map(isOver)).toEqual([
    false,
    true,
    false,
    false,
    false,
  ]);
});

it('says each measure beside the most it may be', () => {
  expect(pageMeasures({ name: 'Home' }, measured, chrome).map(lineOf)[4]).toMatch(/^✗ Home: elements left by a visit +12 {2}of 5$/);
});
