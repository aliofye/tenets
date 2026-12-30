/** Where the shared settings go among those a file extends already: the later one wins, and the file's own settings always do. */
type Place = 'first' | 'last';

/**
 * A JSON settings file's text with `settings` added to what it extends, in their order, everything else and its
 * comments left as they were. A file that extends all of them already comes back unchanged.
 */
export const linkSettings = (text: string, settings: string[], place: Place): string => {
  const extended = /"extends"\s*:\s*(?:\[([^\]]*)\]|("[^"]*"))/;
  const found = extended.exec(text);
  const listed = [...(found?.[1] ?? found?.[2] ?? '').matchAll(/"([^"]*)"/g)].map(([, name = '']) => name);
  if (settings.every((name) => listed.includes(name))) return text;
  const theirs = listed.filter((name) => !settings.includes(name));
  const all = place === 'first' ? [...settings, ...theirs] : [...theirs, ...settings];
  const list = `"extends": [${all.map((name) => JSON.stringify(name)).join(', ')}]`;
  return found ? text.replace(extended, () => list) : text.replace('{', () => `{\n  ${list},`);
};

/** The files a TypeScript config only points to, as Vite's does, or none when it holds the settings itself. */
export const referencesIn = (tsconfig: string): string[] =>
  [...(/"references"\s*:\s*\[([^\]]*)\]/.exec(tsconfig)?.[1] ?? '').matchAll(/"path"\s*:\s*"([^"]+)"/g)].map(([, path = '']) =>
    path.endsWith('.json') ? path : `${path}/tsconfig.json`,
  );
