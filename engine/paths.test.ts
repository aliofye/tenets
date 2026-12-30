import { describe, expect, it } from 'bun:test';
import { fileIn, filledIn, filledText, globsOf, targetIn } from './paths';

const FOLDERS = { server: 'src', http: '{server}/http', routes: '{http}/routes', web: ['apps/one', 'apps/two'], mobile: false, top: '.' } as const;
const folders = { ...FOLDERS, web: [...FOLDERS.web] };

describe('a pattern', () => {
  it('stands for a folder and all in it, or a module with or without its ending', () => {
    expect(['server/store', 'server/store/db.ts', 'server/storefront/a.ts'].map(fileIn(['server/store']))).toEqual([true, true, false]);
    expect(['server/pick.ts', 'server/pick/one.ts', 'server/picker.ts'].map(fileIn(['server/pick.ts']))).toEqual([true, false, false]);
    expect(['server/pick', 'server/pick.js', 'server/picker'].map(targetIn(['server/pick.ts']))).toEqual([true, true, false]);
  });

  it('takes * for one name and ** for any folders between', () => {
    expect(['server/chat/sessions/a.ts', 'server/a/b/sessions/c.ts'].map(fileIn(['server/*/sessions']))).toEqual([true, false]);
    expect(['server/oneText.ts', 'server/a/b/twoText.ts', 'server/a/text.ts'].map(fileIn(['server/**/*Text.ts']))).toEqual([true, true, false]);
    expect(['web/A.tsx', 'web/a.ts'].map(fileIn(['web/**/*.tsx']))).toEqual([true, false]);
  });

  it('is nowhere when there is none, and everywhere at the top', () => {
    expect([fileIn([])('a.ts'), fileIn(['.'])('a.ts')]).toEqual([false, true]);
  });

  it('is given to other tools as globs', () => {
    expect([globsOf('src/http'), globsOf('**/*.test.*'), globsOf('.')]).toEqual([['src/http/**', 'src/http.*'], ['**/*.test.*'], ['**']]);
  });
});

describe('a {folder}', () => {
  it('stands for where the project keeps it, through other folders', () => {
    expect(filledIn(folders, ['{routes}/orders.ts', '{web}/api', '{mobile}/api', 'zod'])).toEqual([
      'src/http/routes/orders.ts',
      'apps/one/api',
      'apps/two/api',
      'zod',
    ]);
    expect(filledText(folders, 'Put it in `{routes}/`, not {mobile}, { ok: true } or {other}')).toBe(
      'Put it in `src/http/routes/`, not mobile, { ok: true } or {other}',
    );
  });

  it('that nobody has is a mistake', () => {
    expect(() => filledIn(folders, ['{rotues}'])).toThrow('No pack has a folder called {rotues}');
  });
});
