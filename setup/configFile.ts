import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { edited, importsIn, namesIn, optionValue, sourceOf } from './configSource';
import type { Source } from './configSource';

export const PACKS = '@aliofye/tenets/packs';
const START = `import { defineTenets } from '@aliofye/tenets';
import {} from '${PACKS}';

/** What this project decided for itself: the editor shows what else can go here. */
export default defineTenets({
  packs: [],
});
`;

/** A new project keeps a changelog from its first day. One that was there before says so itself when it wants that. */
const NEW = START.replace('import {}', 'import { git }').replace('packs: []', 'packs: [git({ changelog: true })]');

/** The import of these packs: beside those that are imported already, or on a line of its own. */
const importEdit = (source: Source, added: string[]) => {
  const names = added.join(', ');
  const found = importsIn(source).find(({ source: from, importKind, specifiers }) => {
    const isNamed = specifiers.every(({ type }) => type === 'ImportSpecifier');
    return from.value === PACKS && importKind !== 'type' && isNamed;
  });
  const last = found?.specifiers.at(-1);
  if (last) {
    return { start: last.end, end: last.end, text: `, ${names}` };
  }
  if (found) {
    return { start: found.start, end: found.source.start, text: `import { ${names} } from ` };
  }
  const start = source.program.body[0]?.start ?? 0;
  return { start, end: start, text: `import { ${names} } from '${PACKS}';\n` };
};

/** The text of a tenets.config.ts with these packs in it, by the names they are imported by, or nothing when it has no list of packs to add to. Those it has stay as they are. */
export const withPacks = (text: string, asked: string[]): string | undefined => {
  const source = sourceOf(text);
  const list = source && optionValue(source, 'packs');
  if (!source || list?.type !== 'ArrayExpression') {
    return undefined;
  }
  const taken = namesIn(source);
  const added = asked.filter((name) => !taken.includes(name));
  if (added.length === 0) {
    return text;
  }
  const calls = added.map((name) => `${name}()`).join(', ');
  const start = list.start + 1;
  return edited(text, [importEdit(source, added), { start, end: start, text: list.elements.length > 0 ? `${calls}, ` : calls }]);
};

/** Writes tenets.config.ts, or adds the packs to the one that is there. */
export const addToConfig = (root: string, asked: string[], isNew = false) => {
  const file = join(root, 'tenets.config.ts');
  const start = isNew ? NEW : START;
  const text = withPacks(existsSync(file) ? readFileSync(file, 'utf8') : start, asked);
  if (text === undefined) {
    throw new Error('tenets.config.ts has no `packs` list to add to');
  }
  writeFileSync(file, text);
};
