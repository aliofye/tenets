/** Whether a TOML file has this table, or one inside it. */
const hasTable = (text: string, table: string): boolean => new RegExp(`^\\[\\[?${table}[\\].]`, 'm').test(text);

/** A TOML file's text with the tables of `added` it lacks at its end, and what it has left as it was. */
export const withTables = (text: string, added: string): string => {
  const missing = added
    .split(/^(?=\[)/m)
    .filter((part) => !hasTable(text, /^\[\[?([^\].]+)/.exec(part)?.[1] ?? ''))
    .map((part) => part.trim());
  return missing.length === 0 ? text : `${[text.trimEnd(), ...missing].filter(Boolean).join('\n\n')}\n`;
};

/** A TOML file's text with these folders in the list `key` of a table it has, but for those the list covers already. */
export const addToTable = (text: string, { table, key }: { table: string; key: string }, folders: string[]): string => {
  const start = text.indexOf(`[${table}]\n`);
  if (start === -1) return text;
  const end = text.indexOf('\n[', start);
  const own = text.slice(start, end === -1 ? undefined : end);
  const list = new RegExp(`^${key}\\s*=\\s*\\[([^\\]]*)\\]`, 'm');
  const inside = list.exec(own)?.[1];
  const added = folders.filter((folder) => !inside?.includes(folder)).map((folder) => `"**/${folder}/**"`);
  if (added.length === 0) return text;
  const line = `${key} = [${[inside?.trim().replace(/,$/, ''), ...added].filter(Boolean).join(', ')}]`;
  const changed = inside === undefined ? own.replace('\n', () => `\n${line}\n`) : own.replace(list, () => line);
  return text.replace(own, () => changed);
};
