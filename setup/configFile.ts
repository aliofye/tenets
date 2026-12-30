import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const PACKS = '@aliofye/tenets/packs';
const START = `import { defineTenets } from '@aliofye/tenets';
import {} from '${PACKS}';

/** What this project decided for itself: the editor shows what else can go here. */
export default defineTenets({
  packs: [],
});
`;
const IMPORT = new RegExp(`import\\s*\\{([^}]*)\\}\\s*from\\s*(['"])${PACKS}\\2`);
const LIST = /\bpacks\s*:\s*\[\s*/;

const namesIn = (list: string): string[] =>
  list
    .split(',')
    .map((name) => name.trim())
    .filter(Boolean);

/** The text of a tenets.config.ts with these packs in it, by the names they are imported by. Those it has stay as they are. */
export const withPacks = (text: string, asked: string[]): string => {
  const found = IMPORT.exec(text);
  if (!LIST.test(text)) throw new Error('tenets.config.ts has no `packs` list to add to');
  const listed = namesIn(found?.[1] ?? '');
  const added = asked.filter((name) => !listed.includes(name));
  if (added.length === 0) return text;
  const line = (quote: string) => `import { ${[...listed, ...added].join(', ')} } from ${quote}${PACKS}${quote}`;
  const imported = found ? text.replace(IMPORT, (_, _names, quote: string) => line(quote)) : `${line("'")};\n${text}`;
  const isEmpty = /\bpacks\s*:\s*\[\s*\]/.test(text);
  return imported.replace(LIST, (start) => `${start}${added.map((name) => `${name}()`).join(', ')}${isEmpty ? '' : ', '}`);
};

/** Writes tenets.config.ts, or adds the packs to the one that is there. */
export const addToConfig = (root: string, asked: string[]) => {
  const file = join(root, 'tenets.config.ts');
  writeFileSync(file, withPacks(existsSync(file) ? readFileSync(file, 'utf8') : START, asked));
};
