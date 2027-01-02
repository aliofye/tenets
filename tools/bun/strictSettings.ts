import { dirname, join } from 'node:path';
import { fieldsOf } from '../../engine/json';
import { parseLoose } from '../../engine/source';

/** What makes TypeScript strict. A project's own tsconfig.json holds these: its build reads that file, and must not need Tenets. */
const STRICT = ['strict', 'noImplicitOverride', 'noFallthroughCasesInSwitch', 'noImplicitReturns', 'noUncheckedIndexedAccess'];

/** What `strict` turns on, each of which can be turned off again by itself. */
const PARTS = [
  'strictNullChecks',
  'noImplicitAny',
  'strictFunctionTypes',
  'strictBindCallApply',
  'strictPropertyInitialization',
  'noImplicitThis',
  'useUnknownInCatchVariables',
];

const settingOf = (name: string): RegExp => new RegExp(`"${name}"\\s*:\\s*(true|false)`);

/** The strict settings a tsconfig.json lacks or turns off. */
export const notStrict = (text: string): string[] => STRICT.filter((name) => settingOf(name).exec(text)?.[1] !== 'true');

type Read = (file: string) => string | null;

/** The folder and those it is in, up to the top of the project. */
const above = (folder: string): string[] => (folder === '.' ? ['.'] : [folder, ...above(dirname(folder))]);

/** What a tsconfig.json says, comments left out. One that cannot be read says nothing here, and the type check says why. */
const fieldsIn = (text: string): Record<string, unknown> => {
  try {
    return fieldsOf(parseLoose(text));
  } catch (error) {
    // Bun reads the same file next, and names what is wrong with it.
    if (error instanceof SyntaxError) {
      return {};
    }
    throw error;
  }
};

/** The files a tsconfig.json builds on, the first of them first. A package's is found in node_modules. */
const extendedBy = (file: string, said: unknown, read: Read): string[] =>
  [said].flat().flatMap((name) => {
    if (typeof name !== 'string') {
      return [];
    }
    const places = name.startsWith('.') ? [join(dirname(file), name)] : above(dirname(file)).map((folder) => join(folder, 'node_modules', name));
    const paths = places.flatMap((place) => [place, `${place}.json`, `${place}/tsconfig.json`]);
    return paths.find((path) => path.endsWith('.json') && read(path) !== null) ?? [];
  });

/** The options that hold for a tsconfig.json: its own, over those of the last it builds on, and so on down. */
const optionsOf = (file: string, read: Read, seen: string[] = []): Record<string, unknown> => {
  if (seen.includes(file)) {
    return {};
  }
  const { extends: bases, compilerOptions } = fieldsIn(read(file) ?? '{}');
  const under = extendedBy(file, bases, read).map((base) => optionsOf(base, read, [...seen, file]));
  return Object.fromEntries([...under, fieldsOf(compilerOptions)].flatMap((options) => Object.entries(options)));
};

/** The strict settings that are off for a tsconfig.json, once what it builds on is counted. */
export const looseIn = (file: string, read: Read): string[] => {
  const options = optionsOf(file, read);
  return [...STRICT.filter((name) => options[name] !== true), ...PARTS.filter((name) => options[name] === false)];
};

/** A tsconfig.json's text made strict by settings of its own, the rest and its comments left as they were. */
export const madeStrict = (text: string): string => {
  const strict = STRICT.reduce((made, name) => made.replace(settingOf(name), `"${name}": true`), text);
  const lines = notStrict(strict).map((name) => `    "${name}": true`);
  if (lines.length === 0) {
    return strict;
  }
  const list = lines.join(',\n');
  // Settings follow the ones put in front of them, unless there are none.
  if (/"compilerOptions"\s*:\s*\{\s*\}/.test(strict)) {
    return strict.replace(/(?<start>"compilerOptions"\s*:\s*\{)\s*\}/, (_, start: string) => `${start}\n${list}\n  }`);
  }
  if (strict.includes('"compilerOptions"')) {
    return strict.replace(/"compilerOptions"\s*:\s*\{/, (start) => `${start}\n${list},`);
  }
  const isEmpty = /^\s*\{\s*\}\s*$/.test(strict);
  return strict.replace(/\{\s*/, () => `{\n  "compilerOptions": {\n${list}\n  }${isEmpty ? '\n' : ',\n  '}`);
};

/** The year of JavaScript a name of TypeScript's stands for. */
const yearOf = (name: unknown): number | undefined => {
  const found = typeof name === 'string' ? /^es(?<year>\d+|next)/i.exec(name)?.groups?.year : undefined;
  if (found === undefined) {
    return undefined;
  }
  if (found.toLowerCase() === 'next') {
    return Infinity;
  }
  const year = Number.parseInt(found, 10);
  return year < 2000 ? year + 2009 : year;
};

/** The newest JavaScript whose types a tsconfig.json has, as a year: by its `lib`, and else by its `target`. Nothing when it does not say. */
export const libOf = (file: string, read: Read): number | undefined => {
  const { lib, target } = optionsOf(file, read);
  const years = (Array.isArray(lib) ? lib : [target]).flatMap((name) => yearOf(name) ?? []);
  return years.length === 0 ? undefined : Math.max(...years);
};
