import type { FilePattern, Folders } from './types';

const ENDING = /(?:\.d)?\.[cm]?[jt]sx?$/;
const NAME = /\{(?<name>[a-zA-Z]+)\}/;

/** A pattern as a regular expression: `*` is one name or part of one, and `**` any folders between. */
const regexOf = (pattern: string): string =>
  pattern
    .replace(/^\.\//, '')
    .replace(/\/$/, '')
    .replaceAll(/[.+()[\]$^|?{}\\]/g, String.raw`\$&`)
    .replaceAll(/\*\*\/|\*\*|\*/g, (stars) => ({ '*': '[^/]*', '**': '.*', '**/': '(?:.+/)?' })[stars] ?? stars);

/** What may follow a pattern: nothing after one with an ending, and what is in the folder or the module's ending after another. */
const rest = (pattern: FilePattern): string => (ENDING.test(pattern) ? '' : String.raw`(?:/.*|(?:\.d)?\.[cm]?[jt]sx?)?`);

/** Whether a file matches one of the patterns. A pattern with an ending is that file alone; one without may be a folder or a module. */
export const fileIn = (patterns: FilePattern[]): ((file: string) => boolean) => {
  if (patterns.length === 0) {
    return () => false;
  }
  if (patterns.includes('.')) {
    return () => true;
  }
  const all = new RegExp(`^(?:${patterns.map((pattern) => regexOf(pattern) + rest(pattern)).join('|')})$`);
  return (file) => all.test(file);
};

/** Whether what an import reaches, written without its ending, matches one of the patterns. */
export const targetIn = (patterns: FilePattern[]): ((target: string) => boolean) => {
  if (patterns.length === 0) {
    return () => false;
  }
  const all = new RegExp(`^(?:${patterns.map((pattern) => regexOf(pattern.replace(ENDING, ''))).join('|')})(?:/.*)?$`);
  return (target) => all.test(target.replace(ENDING, ''));
};

const listOf = (pattern: FilePattern | FilePattern[] | false): FilePattern[] => (pattern === false ? [] : [pattern].flat());

/** A path with `.` folders and doubled slashes taken out, so a name may stand for the top of the project. */
const tidied = (pattern: FilePattern): FilePattern => (pattern === '.' ? pattern : pattern.replace(/^(?:\.\/)+/, ''));

/** Each pattern with its `{folder}`s filled in, once for each folder of that name, and not at all when there is none. */
export const filledIn = (folders: Folders, asked: FilePattern[]): FilePattern[] =>
  asked.flatMap((pattern) => {
    const [whole, name = ''] = NAME.exec(pattern) ?? [];
    if (whole === undefined) {
      return [tidied(pattern)];
    }
    const found = folders[name];
    if (found === undefined) {
      throw new Error(
        `No pack has a folder called {${name}}, in "${pattern}". There are: ${Object.keys(folders).toSorted().join(', ') || 'none'}. Say where it is under \`folders\` in tenets.config.ts, or add the pack that names it`,
      );
    }
    return filledIn(
      folders,
      listOf(found).map((one) => pattern.replace(whole, () => one)),
    );
  });

/** A text with each `{folder}` as the project's own path. A folder it has none of keeps its name. */
export const filledText = (folders: Folders, text: string): string =>
  text.replaceAll(new RegExp(NAME, 'g'), (whole, name: string) => (folders[name] === undefined ? whole : filledIn(folders, [whole]).join(' or ') || name));

/** A pattern as the globs other tools take: the file or folder itself, and all that is in it. */
export const globsOf = (pattern: FilePattern): string[] => {
  if (pattern === '.') {
    return ['**'];
  }
  // A folder named `[id]` is that folder, and not one of two letters.
  const path = pattern.replaceAll(/[[\]]/g, '?');
  return /[^/]\.[^/]+$/.test(path) ? [path] : [`${path}/**`, `${path}.*`];
};
