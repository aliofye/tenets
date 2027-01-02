import { expect, it } from 'bun:test';
import { projectOf } from '../engine/project';
import { madeUp } from '../engine/repo';
import { swallowedErrors } from './swallowedErrors';

const linesIn = async (...code: string[]) => {
  const found = await swallowedErrors().finds(projectOf(madeUp({ 'src/a.ts': code.join('\n') }), { packs: [] }).repo);
  return found.map(({ line }) => line);
};

it('finds an error that is dropped, whatever a comment says of it', async () => {
  expect(await linesIn('try { a(); } catch {}', 'b().catch(() => undefined);', "c().then(read, () => '');")).toEqual([1, 2, 3]);
  expect(await linesIn('// The folder may be gone already.', 'b().catch(() => undefined);')).toEqual([2]);
});

it('lets one be told from the rest', async () => {
  expect(await linesIn('try { a(); } catch (error) {', '  if (!isGone(error)) { throw error; }', '  return undefined;', '}')).toEqual([]);
});

it('lets an error be handed to the caller', async () => {
  expect(
    await linesIn(
      'const f = () => { try { a(); } catch (error) { return error; } };',
      'b().catch((error) => error);',
      'c().catch(problem => problem)',
      'const g = () => { try { a(); } catch ($e) { return $e; } };',
    ),
  ).toEqual([]);
  expect(await linesIn('const f = () => { try { a(); } catch (error) { return errors; } };', 'b().catch((error) => undefined);')).toEqual([1, 2]);
});

it('takes no code in a comment or a text for the real thing', async () => {
  expect(await linesIn('// b().catch(() => true)', 'const made = `try{form()}catch{}`;', "const text = 'b().catch(() => null)';")).toEqual([]);
});

it.each([
  ['code that a template puts in', ["const all = `x ${await get().catch(() => '')} y`;"]],
  ['a pattern with two slashes', ['if (/^https?:\\/\\//.test(url)) load(url).catch(() => undefined);']],
  ['a pattern with a backtick, and one further on', ['const r = /`/;', 'a().catch(() => null);', 'const t = `x`;']],
  ['a pattern that looks like a comment', ['const r = /[/*]/;', 'a().catch(() => null);', '/* x */']],
  ["a quote in a page's words", ["const p = <p>Don't</p>; a().catch(() => null); const q = 'x';"]],
  ['an address', ["const url = 'http://a'; b().catch(() => null);"]],
])('still finds one beside %s', async (_, code) => {
  expect(await linesIn(...code)).toHaveLength(1);
});
