import { expect, it } from 'vitest';
import { drizzle } from './pack';

const written = (config: string) => drizzle().generated?.((file) => (file === 'drizzle.config.ts' ? config : null));

it('finds the folder Drizzle writes its migrations to', () => {
  expect(written("export default { out: './server/store/migrations' };")).toEqual(['server/store/migrations']);
  expect(written('export default {};')).toEqual(['drizzle']);
  expect(drizzle().generated?.(() => null)).toEqual([]);
});
