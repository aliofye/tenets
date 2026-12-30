import { expect, it } from 'bun:test';
import { stonesOf } from './arch';

const arch = { stones: 5, outer: 100, inner: 60, center: { x: 100, y: 100 }, keystone: 10, gap: 2 };

it('lays the stones from left to right, with the keystone in the middle', () => {
  const stones = stonesOf(arch);
  expect(stones.map(({ angle }) => angle)).toEqual([162, 126, 90, 54, 18]);
  expect(stones.map(({ isKeystone }) => isKeystone)).toEqual([false, false, true, false, false]);
  expect(stones[2]?.middle).toEqual({ x: 100, y: 20 });
});

it('has no keystone when no stone is in the middle', () => {
  expect(stonesOf({ ...arch, stones: 4 }).some(({ isKeystone }) => isKeystone)).toBe(false);
});
