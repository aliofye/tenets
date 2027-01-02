import { expect, it } from 'bun:test';
import { projectOf } from '../engine/project';
import { madeUp } from '../engine/repo';
import type { Check, Files } from '../engine/types';
import { colocatedTests } from './names';

const filesFound = async (check: Check, files: Files) => {
  const found = await check.finds(projectOf(madeUp(files), { packs: [] }).repo);
  return found.map(({ file }) => file);
};
const named = (...files: string[]): Files => Object.fromEntries(files.map((file) => [file, '']));

it('asks no file beside a test that goes through the whole app', async () => {
  expect(await filesFound(colocatedTests(), named('e2e/login.spec.ts', 'apps/web/e2e/orders/pay.test.ts'))).toEqual([]);
});

it('takes a test for that of a file with another ending, or with its kind in its name', async () => {
  expect(await filesFound(colocatedTests(), named('a/hooks.ts', 'a/hooks.test.tsx', 'a/orders.ts', 'a/orders.integration.test.ts'))).toEqual([]);
  expect(await filesFound(colocatedTests(), named('a/order.types.ts', 'a/order.types.test.ts'))).toEqual([]);
  expect(await filesFound(colocatedTests(), named('a/hooks.test.tsx', 'a/orders.more.test.ts', 'a/orders.ts'))).toEqual([
    'a/hooks.test.tsx',
    'a/orders.more.test.ts',
  ]);
});
