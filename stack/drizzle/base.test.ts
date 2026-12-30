import { expect, it } from 'vitest';
import { migrationsFolder } from './base';

it("reads where the migrations are from Drizzle's config", () => {
  expect(migrationsFolder("export default defineConfig({ out: './server/store/migrations' });")).toBe('server/store/migrations');
  expect(migrationsFolder('{ "out": "db/" }')).toBe('db');
  expect(migrationsFolder("export default defineConfig({ dialect: 'sqlite' });")).toBe('drizzle');
});
