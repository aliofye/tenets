import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

/** Each tool's config, under any of its names, and the list in it of what the tool leaves alone. */
const LISTS = [
  { files: ['.oxlintrc.json'], key: 'ignorePatterns' },
  { files: ['oxfmt.config.ts', '.oxfmtrc.json', '.oxfmtrc.jsonc'], key: 'ignorePatterns' },
  { files: ['knip.jsonc', 'knip.json', 'knip.ts', 'knip.config.ts', '.knip.json', '.knip.jsonc'], key: 'ignore' },
];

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

/** Has the lint, formatting and unused code tools leave these folders alone. */
export const leaveOut = (root: string, folders: string[]) => {
  for (const { files, key } of LISTS) {
    const file = files.map((name) => join(root, name)).find((path) => existsSync(path));
    if (file) writeFileSync(file, addToList(readFileSync(file, 'utf8'), key, folders));
  }
};
