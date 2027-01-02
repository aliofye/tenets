import { expect, it } from 'bun:test';
import { projectOf } from '../../engine/project';
import { madeUp } from '../../engine/repo';
import { queriesThrow } from './pack';

const thrown = (code: string) => queriesThrow(projectOf(madeUp({ 'src/a.ts': code }), { packs: [] }).repo);

it.each([
  'new QueryClient({ defaultOptions: { queries: { throwOnError: true } } })',
  'new QueryClient({\n  defaultOptions: {\n    queries: { retry: (n) => { return n < 2; }, throwOnError: isFatal },\n  },\n})',
])('%s has every query throw', (code) => {
  expect(thrown(code)).toBe(true);
});

it.each([
  'new QueryClient({ defaultOptions: { queries: { throwOnError: false } } })',
  'new QueryClient({ defaultOptions: { queries: { retry: 1 }, mutations: { throwOnError: true } } })',
  'new QueryClient({ defaultOptions: { queries: { retry: 1 } } });\nuseMutation({ mutationFn, throwOnError: true });',
  'useMutation({ mutationFn, throwOnError: true })',
  '// new QueryClient({ defaultOptions: { queries: { throwOnError: true } } })',
  'type Options = { throwOnError: boolean }',
])('%s does not', (code) => {
  expect(thrown(code)).toBe(false);
});
