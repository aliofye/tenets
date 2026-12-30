import { expect, it } from 'bun:test';
import { verseAt } from './verses';

it.each([
  [0, 'Dies irae, dies illa'],
  [18.5, 'Dies irae, dies illa'],
  [18.6, 'Quantus tremor est futurus'],
  [149, 'Quid sum miser tunc dicturus'],
])('names the verse sung at second %p', (second, latin) => {
  expect(verseAt(second)?.latin).toBe(latin);
});
