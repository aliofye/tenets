import { expect, it } from 'bun:test';
import { findingsIn } from './live';
import { TRIES } from './tries';

it.each(TRIES)('finds $tab broken as the page shows it, and whole once it is fixed', async (tried) => {
  expect((await findingsIn(tried, tried.wrong)).findings.length).toBeGreaterThan(0);
  expect((await findingsIn(tried, tried.right)).findings).toEqual([]);
});
