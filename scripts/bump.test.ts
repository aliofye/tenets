import { expect, it } from 'bun:test';
import { bump } from './bump';

it('moves only what is behind, and keeps how each is pinned', () => {
  const text = '{ "knip": "6.0.0", "react": "^5.0.0", "react-dom": "1.0.0", "other": "1.0.0" }';
  expect(bump(text, { knip: '6.1.0', react: '5.2.0', other: '1.0.0', absent: '2.0.0' })).toEqual({
    text: '{ "knip": "6.1.0", "react": "^5.2.0", "react-dom": "1.0.0", "other": "1.0.0" }',
    changes: ['knip 6.0.0 → 6.1.0', 'react 5.0.0 → 5.2.0'],
  });
});
