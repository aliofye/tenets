import { expect, it } from 'bun:test';
import { fileIn } from './paths';
import { TESTS } from './testFiles';

it.each([
  ['web/Card.test.tsx', true],
  ['test/helpers/server.ts', true],
  ['apps/web/e2e/login.ts', true],
  ['web/__mocks__/clock.ts', true],
  ['web/latest/list.ts', false],
  ['server/testing.ts', false],
])('%s is a test, or helps one: %p', (file, isTest) => {
  expect(fileIn(TESTS)(file)).toBe(isTest);
});
