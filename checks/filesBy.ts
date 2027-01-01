import type { Repo } from '../engine/types';
import { importsIn } from './readImports';

type FilesBy = (repo: Repo) => string[];

const withoutEnding = (path: string): string => path.replace(/(?:\/index)?\.[cm]?[jt]sx?$/, '');

/** What only a program that answers requests says, whichever library it is built with. */
const ANSWERS =
  /\bBun\.serve\(|\bcreateServer\(|\bserve\(\{|\bnew (?:OpenAPI)?Hono\b|\bnew (?:Elysia|Koa)\(|\bexpress\(\)|\b[Ff]astify\(|^\s*['"]use server['"]/m;
/** How React Router, Remix and others name a module no browser gets. */
const NAMED = /\.server\.[cm]?[jt]sx?$/;

/** A module and all it imports, one after another. A type is gone when the program runs. */
const reached = (repo: Repo, first: string[]): string[] => {
  const byPath = new Map(repo.modules.map((file) => [withoutEnding(file), file]));
  const found = new Set(first);
  // A set is walked to its end, those added on the way too.
  for (const file of found)
    for (const { target, values } of importsIn(repo, file)) {
      const next = values.length > 0 ? byPath.get(withoutEnding(target)) : undefined;
      if (next !== undefined) found.add(next);
    }
  return [...found];
};

const known = new WeakMap<Repo, string[]>();

/** The code of a server, wherever the project keeps it: what answers requests, and all that imports. */
export const serverFiles: FilesBy = (repo) => {
  const kept =
    known.get(repo) ??
    reached(
      repo,
      repo.modules.filter((file) => NAMED.test(file) || ANSWERS.test(repo.read(file) ?? '')),
    );
  known.set(repo, kept);
  return kept;
};

/** The modules that import one of these packages, wherever they are. */
export const importing =
  (...packages: string[]): FilesBy =>
  (repo) =>
    repo.modules.filter((file) => importsIn(repo, file).some(({ target }) => packages.some((name) => target === name || target.startsWith(`${name}/`))));
