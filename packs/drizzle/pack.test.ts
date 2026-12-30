import { expect, it } from 'bun:test';
import { drizzle } from './pack';

const written = (config: string) => drizzle().ignores?.((file) => (file === 'drizzle.config.ts' ? config : null));

it('finds the folder Drizzle writes its migrations to', () => {
  expect(written("export default { out: './server/store/migrations' };")).toEqual(['server/store/migrations']);
  expect(written('export default {};')).toEqual(['drizzle']);
  expect(drizzle().ignores?.(() => null)).toEqual([]);
});
