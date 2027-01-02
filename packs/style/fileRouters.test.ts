import { expect, it } from 'bun:test';
import { projectOf } from '../../engine/project';
import { madeUp } from '../../engine/repo';
import { routedPages } from './fileRouters';

const pagesIn = (folder: string, dependency: string, files: string[]): string[] => {
  const all = files.map((file) => `${folder}${file}`);
  const texts = Object.fromEntries(all.map((file) => [file, '']));
  const made = { ...texts, 'package.json': '{ "scripts": { "next": "x" } }', [`${folder}package.json`]: `{ "dependencies": { "${dependency}": "^1.0.0" } }` };
  return all.filter(routedPages(projectOf(madeUp(made), { packs: [] }).repo));
};

it.each([
  ['next', ['app/page.tsx', 'src/app/orders/[id]/not-found.tsx', 'pages/orders/late-ones.tsx', 'app/opengraph-image.tsx']],
  ['expo-router', ['app/_layout.tsx', 'app/orders/[id].tsx', 'app/late-orders.tsx']],
  ['@tanstack/react-router', ['src/routes/__root.tsx', 'src/routes/orders.$id.tsx']],
  ['@react-router/dev', ['app/root.tsx', 'app/routes/orders.$id.tsx']],
])('knows the pages %s reads by name', (dependency, files) => {
  expect(pagesIn('', dependency, files)).toEqual(files);
  expect(pagesIn('apps/web/', dependency, files)).toEqual(files.map((file) => `apps/web/${file}`));
});

it('takes nothing else for a page', () => {
  expect(pagesIn('', 'next', ['app/components/bad-button.tsx', 'web/app/page.tsx', 'src/price.tsx', 'lib/routes/bad-one.ts'])).toEqual([]);
  expect(pagesIn('apps/web/', 'hono', ['src/routes/order-list.ts', 'app/page.tsx'])).toEqual([]);
});
