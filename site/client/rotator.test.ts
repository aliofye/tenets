import { expect, it } from 'bun:test';
import { shuffled } from './rotator';

it('keeps every item once, in the order chance gives them', () => {
  const chances = [0.9, 0.1, 0.5];
  expect(shuffled(['a', 'b', 'c'], () => chances.shift() ?? 0)).toEqual(['b', 'c', 'a']);
});
