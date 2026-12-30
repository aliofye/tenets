import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';

const PACKAGE = join(import.meta.dirname, '..');

/** Where a project finds one of Tenets' own files. */
export const inPackage = (file: string) => `@aliofye/tenets/${relative(PACKAGE, file)}`;

/** Changes one settings file of the project, first making it from `made` when there is none. Answers with its name when it was there and changed. */
export const changeSettings = (path: { root: string; file: string }, made: unknown, change: (text: string) => string): string[] => {
  const full = join(path.root, path.file);
  const isThere = existsSync(full);
  const text = isThere ? readFileSync(full, 'utf8') : `${JSON.stringify(made, null, 2)}\n`;
  const changed = change(text);
  if (!isThere || changed !== text) writeFileSync(full, changed);
  return isThere && changed !== text ? [path.file] : [];
};
