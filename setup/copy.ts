import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const HELPERS = join(import.meta.dirname, '../helpers');

/** Small pieces of code that are easy to get slightly wrong, each with where it usually goes. */
const KNOWN = [
  { name: 'serial', folder: 'server/util', about: 'Work on the same thing runs one at a time' },
  { name: 'background', folder: 'server/util', about: 'Work nobody waits on, whose failure is still logged' },
  { name: 'domainError', folder: 'server/util', about: 'A request turned down on purpose, with a code that knows no HTTP' },
  { name: 'fill', folder: 'server/util', about: 'Puts values in a prompt or message kept in a Markdown file' },
  { name: 'exactly', folder: 'server/util', about: 'A Zod schema that must match its type, optional fields too' },
  { name: 'tied', folder: 'desktop/src', about: 'Runs a command that never outlives the app, even one that is force quit' },
  { name: 'terminalEnv', folder: 'desktop/src', about: "The variables a person's terminal has, which an app opened from Finder lacks" },
  { name: 'webkitFix', folder: 'desktop/src', about: 'Keeps a Mac window from holding on to every panel that was scrolled' },
];

export const helperList = (): string => KNOWN.map(({ name, folder, about }) => `  ${name.padEnd(14)} ${folder.padEnd(14)} ${about}`).join('\n');

/** A helper and the ones it builds on. */
const withParts = (name: string): string[] => {
  const file = join(HELPERS, `${name}.ts`);
  const text = existsSync(file) ? readFileSync(file, 'utf8') : '';
  return [name, ...[...text.matchAll(/from '\.\/(\w+)'/g)].flatMap(([, part = '']) => withParts(part))];
};

/**
 * Copies a helper into the project, with its test and what it builds on. It is the project's own from then on: no update
 * touches it. A file that is there stays. Answers with the files it wrote and the ones it left.
 */
export const copyHelper = (root: string, name: string, asked?: string): { wrote: string[]; kept: string[] } => {
  const known = KNOWN.find((helper) => helper.name === name);
  if (!known) throw new Error(`There is no helper "${name}". There are:\n${helperList()}`);
  const folder = asked ?? known.folder;
  const parts = new Set(withParts(name));
  const files = readdirSync(HELPERS)
    .filter((file) => parts.has(file.split('.')[0] ?? ''))
    .toSorted();
  const [kept, missing] = [true, false].map((isThere) => files.filter((file) => existsSync(join(root, folder, file)) === isThere));
  mkdirSync(join(root, folder), { recursive: true });
  for (const file of missing ?? []) writeFileSync(join(root, folder, file), readFileSync(join(HELPERS, file)));
  const inFolder = (list: string[] = []) => list.map((file) => join(folder, file));
  return { wrote: inFolder(missing), kept: inFolder(kept) };
};
