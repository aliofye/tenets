import { expect, it } from 'bun:test';
import { projectOf } from '../engine/project';
import { madeUp } from '../engine/repo';
import { suppressions } from './suppressions';

const linesIn = async (...code: string[]) => {
  const found = await suppressions().finds(projectOf(madeUp({ 'src/a.tsx': code.join('\n') }), { packs: [] }).repo);
  return found.map(({ line }) => line);
};

it.each([
  '// eslint-disable-next-line no-console -- it is fine',
  'const one = two; // eslint-disable-line',
  '/* eslint-disable */',
  "const url = 'http://a'; // oxlint-disable-line no-var",
  '  // @ts-expect-error -- the types are wrong',
  '  {/* @ts-ignore */}',
  ' * @ts-ignore',
  '// @ts-nocheck',
  '// prettier-ignore',
  '// Stryker disable all',
])('finds %s, whatever reason it gives', async (line) => {
  expect(await linesIn('const a = 1;', line)).toEqual([2]);
});

it('looks in tests too', async () => {
  const { repo } = projectOf(madeUp({ 'a.test.ts': '// @ts-expect-error -- it is refused\n', 'notes.md': '// @ts-ignore\n' }), { packs: [] });
  expect(await suppressions().finds(repo)).toMatchObject([{ file: 'a.test.ts', line: 1 }]);
});

it('takes no text or word about one for the real thing', async () => {
  expect(
    await linesIn(
      "const example = '// eslint-disable-next-line';",
      'const other = `/* eslint-disable */`;',
      '// What eslint-disable does is explained there.',
      '// eslint is on',
    ),
  ).toEqual([]);
});
