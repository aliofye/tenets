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
  expect(withPacks("import {} from '@aliofye/tenets/packs';\nexport default defineTenets({ packs: [] });\n", ['hono'])).toBe(
    "import { hono } from '@aliofye/tenets/packs';\nexport default defineTenets({ packs: [hono()] });\n",
  );
  expect(withPacks('export default {};', ['hono'])).toBeUndefined();
});

it('adds beside comments, and to a folder or a list of any name', () => {
  const from = "from '@aliofye/tenets/packs';";
  expect(
    withPacks(`import {\n  style, // ours\n} ${from}\nconst mine = [style()];\nexport default { packs: mine, folders: { server: 'api' } };\n`, ['server']),
  ).toBe(`import {\n  style, server, // ours\n} ${from}\nconst mine = [server(), style()];\nexport default { packs: mine, folders: { server: 'api' } };\n`);
});
