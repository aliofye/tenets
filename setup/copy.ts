import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const HELPERS = join(import.meta.dirname, '../helpers');

/** Small pieces of code that are easy to get slightly wrong, each with what it is for. */
const KNOWN = [
  { name: 'serial', about: 'Work on the same thing runs one at a time' },
  { name: 'background', about: 'Work nobody waits on, whose failure is still logged' },
  { name: 'domainError', about: 'A request turned down on purpose, with a code that knows no HTTP' },
  { name: 'fill', about: 'Puts values in a prompt or message kept in a Markdown file' },
  { name: 'exactly', about: 'A Zod schema that must match its type, optional fields too' },
];

export const helperList = (): string => KNOWN.map(({ name, about }) => `  ${name.padEnd(14)} ${about}`).join('\n');

/** A helper and the ones it builds on. */
const withParts = (name: string): string[] => {
  const file = join(HELPERS, `${name}.ts`);
  const text = existsSync(file) ? readFileSync(file, 'utf8') : '';
  return [name, ...[...text.matchAll(/from '\.\/(?<part>\w+)'/g)].flatMap(([, part = '']) => withParts(part))];
};

/**
 * Copies a helper into a folder of the project, with its test and what it builds on. It is the project's own from then on: no update
 * touches it. A file that is there stays. Answers with the files it wrote and the ones it left.
 */
export const copyHelper = (root: string, name: string, folder: string | undefined): { wrote: string[]; kept: string[] } => {
  if (!KNOWN.some((helper) => helper.name === name)) {
    throw new Error(`There is no helper "${name}". There are:\n${helperList()}`);
  }
  if (folder === undefined) {
    throw new Error(`Say which folder it goes in: \`tenets copy ${name} <folder>\``);
  }
  const parts = new Set(withParts(name));
  const files = readdirSync(HELPERS)
    .filter((file) => parts.has(file.split('.')[0] ?? ''))
    .toSorted();
  const [kept, missing] = [true, false].map((isThere) => files.filter((file) => existsSync(join(root, folder, file)) === isThere));
  mkdirSync(join(root, folder), { recursive: true });
  for (const file of missing ?? []) {
    writeFileSync(join(root, folder, file), readFileSync(join(HELPERS, file)));
  }
  const inFolder = (list: string[] = []) => list.map((file) => join(folder, file));
  return { wrote: inFolder(missing), kept: inFolder(kept) };
};
