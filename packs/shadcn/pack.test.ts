import { expect, it } from 'vitest';
import { shadcn } from './pack';

const written = (settings: string | null) => shadcn().generated?.(() => settings);

it('finds the folder shadcn writes to, under whatever folder its short form stands for', () => {
  expect(written('{ "aliases": { "ui": "~/shared/ui" } }')).toEqual(['**/shared/ui']);
  expect(written('{}')).toEqual(['**/components/ui']);
  expect(written(null)).toEqual([]);
});
