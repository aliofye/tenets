import { expect, it } from 'bun:test';
import { shadcn } from './pack';

const written = (settings: string | null) => shadcn().ignores?.(() => settings);

it('finds the folder shadcn writes to, under whatever folder its short form stands for', () => {
  expect(written('{ "aliases": { "ui": "~/shared/ui" } }')).toEqual(['**/shared/ui']);
  expect(written('{ "aliases": { "ui": "#components/ui" } }')).toEqual(['**/components/ui']);
  expect(written('{}')).toEqual(['**/components/ui']);
  expect(written(null)).toEqual([]);
});
