import { expect, it } from 'bun:test';
import { withPacks } from './configFile';

const config = (names: string, list: string) =>
  `import { defineTenets } from '@aliofye/tenets';\nimport { ${names} } from '@aliofye/tenets/packs';\n\nexport default defineTenets({\n  packs: [${list}],\n});\n`;

it('adds packs to those a config has, with their options, each once', () => {
  expect(withPacks(config('style', 'style({ fileLines: 500 })'), ['hono', 'style'])).toBe(config('style, hono', 'hono(), style({ fileLines: 500 })'));
  expect(withPacks(config('style', 'style()'), ['style'])).toBe(config('style', 'style()'));
});

it('starts the list, and the import', () => {
  expect(withPacks('export default defineTenets({\n  packs: [],\n});\n', ['hono'])).toBe(
    "import { hono } from '@aliofye/tenets/packs';\nexport default defineTenets({\n  packs: [hono()],\n});\n",
  );
  expect(() => withPacks('export default {};', ['hono'])).toThrow('no `packs` list');
});
