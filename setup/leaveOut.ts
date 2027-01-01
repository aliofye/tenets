import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

/** A config's text with these folders in the list named `key`, its comments and the rest left as they were. A folder the list covers already isn't added. */
export const addToList = (text: string, key: string, folders: string[]): string => {
  const list = new RegExp(`(["']?)\\b${key}\\1\\s*:\\s*\\[([^\\]]*)\\]`);
  const found = list.exec(text);
  const missing = folders.filter((folder) => !found?.[2]?.includes(folder)).map((folder) => `**/${folder}/**`);
  if (missing.length === 0) return text;
  const quote = /^\s*\{/.test(text) || text.includes('"') ? '"' : "'";
  const added = missing.map((pattern) => `${quote}${pattern}${quote}`);
  if (found)
    return text.replace(list, (whole, _quote, inside: string) =>
      whole.replace(`[${inside}]`, () => `[${[inside.trim().replace(/,$/, ''), ...added].filter(Boolean).join(', ')}]`),
    );
  const name = quote === '"' ? `"${key}"` : key;
  return text.replace(/(^\s*|export default [^{]*)\{/, (start) => `${start}\n  ${name}: [${added.join(', ')}],`);
};

/** A config's text in which `key` is a list: of the one text that stood there, or of what the tool takes when nothing does. */
export const withList = (text: string, key: string, otherwise: string[]): string => {
  if (new RegExp(`\\b${key}\\b["']?\\s*:\\s*\\[`).test(text)) return text;
  const one = new RegExp(`(\\b${key}\\b["']?\\s*:\\s*)("[^"]*"|'[^']*')`);
  if (one.test(text)) return text.replace(one, (_, name: string, only: string) => `${name}[${only}]`);
  const isJson = /^\s*(?:\/\/.*\s*)*\{/.test(text);
  return text.replace(/(^\s*(?:\/\/.*\s*)*|export default [^{]*)\{/, (start) => `${start}\n  ${isJson ? `"${key}"` : key}: ${JSON.stringify(otherwise)},`);
};

/** Has a tool leave these folders alone, by the list named `key` in its config, which goes by any of these names. Answers with the name of the config when that changed it. */
export const leaveOut = (root: string, { files, key, otherwise }: { files: string[]; key: string; otherwise?: string[] }, folders: string[]): string[] => {
  const name = files.find((one) => existsSync(join(root, one)));
  if (name === undefined || folders.length === 0) return [];
  const text = readFileSync(join(root, name), 'utf8');
  const changed = addToList(otherwise ? withList(text, key, otherwise) : text, key, folders);
  if (changed === text) return [];
  writeFileSync(join(root, name), changed);
  return [name];
};
