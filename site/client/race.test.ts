import { expect, it } from 'bun:test';
import { raceAt } from './race';

it('loses a change when the second reads before the first has written', () => {
  expect(raceAt(10, false)).toMatchObject({ reads: 3, writes: 4 });
  expect(raceAt(45, false)).toMatchObject({ reads: 4, writes: 5 });
});

it('never loses one when they take turns', () => {
  for (const asked of [0, 10, 39, 60]) expect(raceAt(asked, true).writes).toBe(5);
});
