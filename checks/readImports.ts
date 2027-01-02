import { dirname, join, normalize } from 'node:path';
import { lineAt, parseLoose, withoutComments } from '../engine/source';
import type { Repo } from '../engine/types';

/**
 * An import in a module: a relative one as the path it reaches from the project's top, a package by its name. `values` names
 * what it takes as values, not types: `default`, `*` for all of it or a dynamic import, and each name.
 */
export interface Import {
  target: string;
  line: number;
  typeOnly: boolean;
  values: string[];
}

const parts = (text: string): string[] =>
  text
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean);

/** What an import's clause (between `import` and `from`) takes as values. */
const valuesOf = (clause: string, typeOnly: boolean): string[] => {
  if (typeOnly) {
    return [];
  }
  const outside = parts(clause.replace(/\{[^}]*\}/, '')).map((part) => (part.startsWith('*') ? '*' : 'default'));
  const inside = parts(/\{(?<named>[^}]*)\}/.exec(clause)?.groups?.named ?? '').filter((part) => !part.startsWith('type '));
  return [...outside, ...inside.map((part) => part.split(/\s+as\s+/)[0] ?? part)];
};

const STATEMENT = /^[ \t]*(?:import|export)(?<type>\s+type)?\b(?<clause>[^;'"`=()]*?)\bfrom\s*(?<quote>['"])(?<from>[^'"\n]+)\k<quote>/gm;
const SIDE_EFFECT = /^[ \t]*import\s*(?<quote>['"])(?<from>[^'"\n]+)\k<quote>/gm;
const DYNAMIC = /\b(?:import|require)\(\s*(?<quote>['"])(?<from>[^'"\n]+)\k<quote>\s*\)/g;

interface Alias {
  start: string;
  to: string;
}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;

/** The short forms tsconfig.json gives paths, such as `@/` for `web/`, each from the folder that file is in. */
export const aliasesIn = (tsconfig: string | null, folder = '.'): Alias[] => {
  const found = tsconfig === null ? {} : parseLoose(tsconfig);
  const options = isRecord(found) && isRecord(found.compilerOptions) ? found.compilerOptions : {};
  const base = typeof options.baseUrl === 'string' ? options.baseUrl : '.';
  return Object.entries(isRecord(options.paths) ? options.paths : {}).flatMap(([start, targets]) => {
    const to: unknown = Array.isArray(targets) ? targets.at(0) : undefined;
    return typeof to === 'string' && start.endsWith('*') ? [{ start: start.slice(0, -1), to: join(folder, base, to).replace(/\*$/, '') }] : [];
  });
};

/** What an import's words reach, from the file they are in. */
const reached = (file: string, words: string, aliases: Alias[]): string => {
  if (words.startsWith('.')) {
    return normalize(join(dirname(file), words));
  }
  const alias = aliases.find(({ start }) => words.startsWith(start));
  if (alias) {
    return normalize(alias.to + words.slice(alias.start.length));
  }
  // Without a tsconfig.json that says, `@/` is the app's own folder, as shadcn and Vite set it up.
  return words.replace(/^@\//, `${file.split('/')[0] ?? ''}/`);
};

/** Every import in a file's source. */
export const importsOf = (file: string, source: string, aliases: Alias[] = []): Import[] => {
  const code = withoutComments(source);
  const at = (match: RegExpExecArray) => lineAt(code, match.index + match[0].length);
  const statements = [...code.matchAll(STATEMENT)].map((match) => {
    const typeOnly = match[1] !== undefined;
    return { target: match[4] ?? '', line: at(match), typeOnly, values: valuesOf(match[2] ?? '', typeOnly) };
  });
  const others = [...code.matchAll(SIDE_EFFECT), ...code.matchAll(DYNAMIC)];
  const whole = others.map((match) => ({ target: match[2] ?? '', line: at(match), typeOnly: false, values: ['*'] }));
  return [...statements, ...whole].map((found) => ({ ...found, target: reached(file, found.target, aliases) }));
};

interface Known {
  aliases: Map<string, Alias[]>;
  imports: Map<string, Import[]>;
}
const known = new WeakMap<Repo, Known>();

/** The short forms that hold in a folder: those of the nearest tsconfig.json with any, as each package of a monorepo has its own. */
const aliasesAt = (repo: Repo, aliases: Known['aliases'], folder: string): Alias[] => {
  const before = aliases.get(folder);
  if (before) {
    return before;
  }
  const own = aliasesIn(repo.read(join(folder, 'tsconfig.json')), folder);
  const found = own.length > 0 || folder === '.' ? own : aliasesAt(repo, aliases, dirname(folder));
  aliases.set(folder, found);
  return found;
};

/** The imports of a file in a project, read once however many tenets ask. */
export const importsIn = (repo: Repo, file: string): Import[] => {
  const kept: Known = known.get(repo) ?? { aliases: new Map(), imports: new Map() };
  known.set(repo, kept);
  const found = kept.imports.get(file) ?? importsOf(file, repo.read(file) ?? '', aliasesAt(repo, kept.aliases, dirname(file)));
  kept.imports.set(file, found);
  return found;
};
