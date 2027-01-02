import { join } from 'node:path';
import { fileIn } from '../engine/paths';
import { withoutComments } from '../engine/source';
import type { Repo } from '../engine/types';
import { importsIn } from './readImports';

type FilesBy = (repo: Repo) => string[];

const anyOf = (...patterns: RegExp[]): RegExp => new RegExp(patterns.map(({ source }) => source).join('|'), 'm');

/** Node's own server. Vite and others have a `createServer` too, which serves nobody but whoever builds the app. */
const NODE_SERVER = /^\s*import\b[^;'"]*\bcreate(?:Secure)?Server\b[^;'"]*['"](?:node:)?http[s2]?['"]|\bhttp[s2]?\.create(?:Secure)?Server\(/;

/** What a program says that waits for requests by itself, and so has to be stopped. */
export const LISTENS = anyOf(
  NODE_SERVER,
  /\b(?:Bun|Deno)\.serve\s*[(<]|\bserve\(\{/,
  /\.listen\(\s*(?:\d|\{[^}]*\bport\b|(?:\w+\.)*(?:port|PORT)\b|(?:Number|parseInt)\(|process\.env)/,
);

/** What a server says, whichever library it is built with. */
export const SERVES = anyOf(LISTENS, /\bnew (?:OpenAPI)?Hono\b|\bnew (?:Elysia|Koa)\b|\bexpress\(\)|\b[Ff]astify\(|\bNestFactory\.create\b/);

/** A function that answers, and that a host such as Next.js or Cloudflare calls. */
const ANSWERS = /^export (?:async )?(?:function|const) (?:GET|POST|PUT|PATCH|DELETE)\b|^export default \{[^}]*\bfetch\b/m;
const USE_SERVER = /^\s*['"]use server['"]/;
/** How React Router, Remix and others name a module no browser gets. */
const NAMED = /\.server\.[cm]?[jt]sx?$/;

/** Code without what is in its strings, which may show code as an example. */
const withoutStrings = (code: string): string =>
  code.replaceAll(/`(?:\\.|[^`\\])*`/gs, '``').replaceAll(/(?<quote>['"])(?:\\.|(?!\k<quote>)[^\\\n])*\k<quote>/g, '$<quote>$<quote>');

const isServer = (repo: Repo, file: string): boolean => {
  const code = withoutComments(repo.read(file) ?? '');
  return NAMED.test(file) || anyOf(NODE_SERVER, USE_SERVER).test(code) || anyOf(SERVES, ANSWERS).test(withoutStrings(code));
};

const withoutEnding = (path: string): string => path.replace(/\/$/, '').replace(/\.[cm]?[jt]sx?$/, '');

/** Where each package of a monorepo is, by its name. */
const packagesIn = (repo: Repo): { name: string; folder: string }[] =>
  repo.files
    .filter((file) => file.endsWith('/package.json'))
    .flatMap((file) => {
      const name = /"name"\s*:\s*"(?<name>[^"]+)"/.exec(repo.read(file) ?? '')?.groups?.name;
      return name === undefined ? [] : [{ name, folder: file.replace(/\/package\.json$/, '') }];
    });

/** The module an import reaches, if it is one of the project's own. */
const finderOf = (repo: Repo): ((target: string) => string | undefined) => {
  const [byPath, packages] = [new Map(repo.modules.map((file) => [withoutEnding(file), file])), packagesIn(repo)];
  const at = (path: string) => byPath.get(withoutEnding(path)) ?? byPath.get(join(path, 'index'));
  return (target) => {
    const own = at(target);
    const from = own === undefined ? packages.find(({ name }) => target === name || target.startsWith(`${name}/`)) : undefined;
    if (!from) {
      return own;
    }
    const rest = target.slice(from.name.length);
    return at(`${from.folder}${rest}`) ?? at(`${from.folder}/src${rest}`);
  };
};

interface Found {
  server: string[];
  api: string[];
}
const known = new WeakMap<Repo, Found>();

/** A page a server draws runs in the browser too, and is held to what holds there. */
const isPage = (file: string): boolean => /\.[jt]sx$/.test(file);

const foundIn = (repo: Repo): Found => {
  const find = finderOf(repo);
  // A project that says where its server is has code there that no request reaches, such as a job.
  const isPlaced = fileIn(repo.folders.server === undefined ? [] : repo.where(['{server}']));
  const server = new Set(repo.modules.filter((file) => isPlaced(file) || isServer(repo, file)));
  const types = new Set<string>();
  // A set is walked to its end, those added on the way too.
  for (const file of server) {
    for (const { target, values } of importsIn(repo, file)) {
      const next = find(target);
      // A type is gone when the program runs.
      if (next !== undefined && !isPage(next)) {
        (values.length > 0 ? server : types).add(next);
      }
    }
  }
  return { server: [...server], api: [...new Set([...server, ...types])] };
};

const kept = (repo: Repo): Found => {
  const found = known.get(repo) ?? foundIn(repo);
  known.set(repo, found);
  return found;
};

/** The code of a server, wherever the project keeps it: what answers requests, and all that imports. */
export const serverFiles: FilesBy = (repo) => kept(repo).server;

/** The code of a server and the types it takes from elsewhere, which may say what it sends. */
export const apiFiles: FilesBy = (repo) => kept(repo).api;

/** The modules that import one of these packages, wherever they are. */
export const importing =
  (...packages: string[]): FilesBy =>
  (repo) =>
    repo.modules.filter((file) => importsIn(repo, file).some(({ target }) => packages.some((name) => target === name || target.startsWith(`${name}/`))));
