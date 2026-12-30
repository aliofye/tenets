import { expect, it } from 'bun:test';
import { panesOf, sharesOf } from './rose';

it.each([40, 106, 131])('has a pane for each of %i tenets', (count) => {
  expect(panesOf(count)).toHaveLength(count);
  expect(sharesOf(count).reduce((sum, share) => sum + share, 0)).toBe(count);
});

it('goes round with the clock', () => {
  const angles = panesOf(106).map(({ angle }) => angle);
  expect(angles).toEqual(angles.toSorted((one, two) => one - two));
});
