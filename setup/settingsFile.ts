import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

/** Changes one settings file of the project, first making it from `made` when there is none. Answers with its name when it was there and changed. */
export const changeSettings = (path: { root: string; file: string }, made: unknown, change: (text: string) => string): string[] => {
  const full = join(path.root, path.file);
  const isThere = existsSync(full);
  const text = isThere ? readFileSync(full, 'utf8') : `${JSON.stringify(made, null, 2)}\n`;
  const changed = change(text);
  if (!isThere || changed !== text) writeFileSync(full, changed);
  return isThere && changed !== text ? [path.file] : [];
};

/** Writes a tool's settings file, by the first of its names, unless the project has one by any of them. */
export const startSettings = (root: string, names: string[], text: string) => {
  const [first] = names;
  if (first !== undefined && !names.some((name) => existsSync(join(root, name)))) writeFileSync(join(root, first), text);
};
