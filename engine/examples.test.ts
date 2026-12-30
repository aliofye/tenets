import { expect, it } from 'bun:test';
import { exampleProblems } from './examples';
import type { Tenet } from './types';

const tenet = (text: string): Tenet => ({
  id: 'own/no-bad',
  says: 'x',
  why: 'x',
  check: {
    finds: ({ read }) =>
      (read('a.ts') ?? '').split('\n').flatMap((line, index) => (line.startsWith('bad') ? [{ file: 'a.ts', line: index + 1, says: line }] : [])),
  },
  example: { 'a.ts': text },
});

it('holds an example to its marks, both ways', async () => {
  expect(await exampleProblems(tenet('good\nbad // ✗'), [])).toEqual([]);
  expect(await exampleProblems(tenet('good // ✗\nbad'), [])).toEqual([
    'own/no-bad: marked as wrong, and not found: a.ts:1',
    'own/no-bad: found, and not marked as wrong: a.ts:2',
  ]);
});
