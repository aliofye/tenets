import { expect, it } from 'bun:test';
import { bump } from './bump';

it('moves only what is behind, and keeps how each is pinned', () => {
  const text = '{ "knip": "6.0.0", "vitest": "^5.0.0", "vitest-more": "1.0.0", "oxfmt": "1.0.0" }';
  expect(bump(text, { knip: '6.1.0', vitest: '5.2.0', oxfmt: '1.0.0', other: '2.0.0' })).toEqual({
    text: '{ "knip": "6.1.0", "vitest": "^5.2.0", "vitest-more": "1.0.0", "oxfmt": "1.0.0" }',
    changes: ['knip 6.0.0 → 6.1.0', 'vitest 5.0.0 → 5.2.0'],
  });
});
