import { expect, it } from 'bun:test';
import { changed, dropOption, dropPack, dropRules, renameRules } from './migrateConfig';

const changes = [dropPack('gone'), dropRules(['hono/left']), dropOption('old'), renameRules({ 'hono/before': 'hono/after' })];

/** Without what only a formatter sees to. */
const plain = (text: string): string => text.replaceAll(/\s+/g, '').replaceAll(/,(?=[\]})])/g, '');

/** A config with these imports, these packs, and this after them. */
const config = (names: string, list: string, more = '') =>
  `import { ${names} } from '@aliofye/tenets/packs';\n\nexport default defineTenets({\n  packs: [${list}],\n${more}});\n`;

/** What the changes make of a config, and then of that, which is the same. */
const twice = (before: string): string[] => {
  const now = changed(before, changes);
  return [now, changed(now, changes)].map(plain);
};
const both = (after: string): string[] => [after, after].map(plain);

it('takes out what is gone, renames what has another name, and leaves the rest', () => {
  expect(
    twice(
      `import { old } from './old';\n${config(
        'gone, hono',
        'hono({ a: [1, 2] }), gone({ b: ")" })',
        `  folders: { old: 'src/old' },
  rules: {
    'hono/kept': { severity: 'off', reason: 'ours' },
    // Why we let this past.
    'gone/one': { ignores: { 'src/a.ts': "it's (fine), for now" } },
    'hono/left': { severity: 'off', reason: 'x' },
    'hono/before': { severity: 'off', reason: 'y' },
  },
  old,
`,
      )}`,
    ),
  ).toEqual(
    both(
      config(
        'hono',
        'hono({ a: [1, 2] })',
        "  folders: { old: 'src/old' },\n  rules: {\n    'hono/kept': { severity: 'off', reason: 'ours' },\n    'hono/after': { severity: 'off', reason: 'y' },\n  },\n",
      ),
    ),
  );
});

it('never takes a comment, a text or a pattern for code', () => {
  expect(twice(config('gone, hono', "\n    hono(),\n    // gone (the desktop shell), which we don't use\n    gone(),\n  "))).toEqual(
    both(config('hono', '\n    hono(),\n  ')),
  );
  const named = config(
    'hono',
    'hono()',
    "  rules: { 'hono/kept': { severity: 'off', reason: 'gone (the shell) does this' } },\n  tenets: [{ says: \"'gone/one': no\" }],\n",
  );
  expect(twice(named)).toEqual(both(named));
  expect(twice(config('hono', 'hono()', "  old: { match: /[({'\"]/, pages: ['/,}'] },\n  include: ['src'],\n"))).toEqual(
    both(config('hono', 'hono()', "  include: ['src'],\n")),
  );
});

it('knows a pack by any name it is imported by', () => {
  expect(twice(config('gone as shell, hono', 'shell(), hono()'))).toEqual(both(config('hono', 'hono()')));
  const all = (list: string) => `import * as packs from '@aliofye/tenets/packs';\n\nexport default defineTenets({ packs: [${list}] });\n`;
  expect(twice(all('packs.hono(), packs.gone()'))).toEqual(both(all('packs.hono()')));
});

it('leaves alone what is the project’s own, by whatever name', () => {
  const own = `import { gone } from './ours';\nconst limits = {\n  old: 200,\n};\n${config('hono', 'hono(), gone()', "  rules: { 'gone/mine': { severity: 'off', reason: 'ours' } },\n  tenets: [limits.old],\n")}`;
  expect(twice(own)).toEqual(both(own));
  const tenet = config('hono', 'hono()', "  rules: { 'hono/left': { severity: 'off', reason: 'ours' } },\n  tenets: [{ id: 'hono/left' }],\n");
  expect(twice(tenet)).toEqual(both(tenet));
});

it('follows a list with a name, and an import that is still used stays', () => {
  const listed = (names: string, list: string) =>
    `import { ${names} } from '@aliofye/tenets/packs';\nconst packs = [${list}];\nexport default defineTenets({ packs } satisfies Config);\n`;
  expect(twice(listed('hono, gone', 'hono(), gone()'))).toEqual(both(listed('hono', 'hono()')));
  const used = (option: string) => `import { one } from './one';\nexport default defineTenets({ packs: [], ${option}tenets: [one] });\n`;
  expect(twice(used('old: { one }, '))).toEqual(both(used('')));
});

it('reads a file with the line ends of Windows, and leaves one it cannot read', () => {
  expect(changed(config('gone, hono', 'gone(), hono()').replaceAll('\n', '\r\n'), changes)).not.toContain('gone');
  expect(changed('import { gone } from', changes)).toBe('import { gone } from');
});
