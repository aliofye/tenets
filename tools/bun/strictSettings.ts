import { dirname, join } from 'node:path';

/** What makes TypeScript strict. A project's own tsconfig.json holds these: its build reads that file, and must not need Tenets. */
const STRICT = ['strict', 'noImplicitOverride', 'noFallthroughCasesInSwitch', 'noImplicitReturns', 'noUncheckedIndexedAccess'];

const settingOf = (name: string): RegExp => new RegExp(`"${name}"\\s*:\\s*(true|false)`);

/** The strict settings a tsconfig.json lacks or turns off. */
export const notStrict = (text: string): string[] => STRICT.filter((name) => settingOf(name).exec(text)?.[1] !== 'true');

type Read = (file: string) => string | null;

/** The folder and those it is in, up to the top of the project. */
const above = (folder: string): string[] => (folder === '.' ? ['.'] : [folder, ...above(dirname(folder))]);

/** The files a tsconfig.json builds on, the first of them first. A package's is found in node_modules. */
const extendedBy = (file: string, text: string, read: Read): string[] => {
  const said = /"extends"\s*:\s*(\[[^\]]*\]|"[^"]*")/.exec(text)?.[1] ?? '';
  return [...said.matchAll(/"([^"]+)"/g)].flatMap(([, name = '']) => {
    const places = name.startsWith('.') ? [join(dirname(file), name)] : above(dirname(file)).map((folder) => join(folder, 'node_modules', name));
    const paths = places.flatMap((place) => [place, `${place}.json`, `${place}/tsconfig.json`]);
    return paths.find((path) => path.endsWith('.json') && read(path) !== null) ?? [];
  });
};

/** What a tsconfig.json says of each strict setting: itself, or else the last of those it builds on that says anything. */
const saidOf = (file: string, read: Read, seen: string[] = []): Record<string, string> => {
  if (seen.includes(file)) return {};
  const text = read(file) ?? '';
  const own = STRICT.flatMap((name) => {
    const said = settingOf(name).exec(text)?.[1];
    return said === undefined ? [] : [[name, said] as const];
  });
  const under = extendedBy(file, text, read).flatMap((base) => Object.entries(saidOf(base, read, [...seen, file])));
  return Object.fromEntries([...under, ...own]);
};

/** The strict settings that are off for a tsconfig.json, once what it builds on is counted. */
export const looseIn = (file: string, read: Read): string[] => {
  const said = saidOf(file, read);
  return STRICT.filter((name) => said[name] !== 'true');
};

/** A tsconfig.json's text made strict by settings of its own, the rest and its comments left as they were. */
export const madeStrict = (text: string): string => {
  const strict = STRICT.reduce((made, name) => made.replace(settingOf(name), `"${name}": true`), text);
  const lines = notStrict(strict).map((name) => `    "${name}": true`);
  if (lines.length === 0) return strict;
  const list = lines.join(',\n');
  // Settings follow the ones put in front of them, unless there are none.
  if (/"compilerOptions"\s*:\s*\{\s*\}/.test(strict))
    return strict.replace(/("compilerOptions"\s*:\s*\{)\s*\}/, (_, start: string) => `${start}\n${list}\n  }`);
  if (strict.includes('"compilerOptions"')) return strict.replace(/"compilerOptions"\s*:\s*\{/, (start) => `${start}\n${list},`);
  const isEmpty = /^\s*\{\s*\}\s*$/.test(strict);
  return strict.replace(/\{\s*/, () => `{\n  "compilerOptions": {\n${list}\n  }${isEmpty ? '\n' : ',\n  '}`);
};
