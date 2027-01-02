import { existsSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { dirname, isAbsolute, join, relative } from 'node:path';
import { fileIn } from '../../engine/paths';
import { ignoredIn } from '../../engine/project';
import { STRICTER } from '../../engine/types';
import type { Finding, Project, Repo, Tool } from '../../engine/types';
import { runBun } from './runBun';
import { looseIn, madeStrict } from './strictSettings';

type Read = Repo['read'];

/** The configs a tsconfig.json points to. */
const referencesIn = (file: string, text: string): string[] =>
  [...(/"references"\s*:\s*\[(?<list>[^\]]*)\]/.exec(text)?.groups?.list ?? '').matchAll(/"path"\s*:\s*"(?<path>[^"]+)"/g)].map(([, path = '']) =>
    join(dirname(file), path.endsWith('.json') ? path : `${path}/tsconfig.json`),
  );

/** This config and every one it leads to, after those that were reached before. */
const reached = (read: Read, seen: string[], file: string): string[] =>
  seen.includes(file) ? seen : referencesIn(file, read(file) ?? '').reduce((found, next) => reached(read, found, next), [...seen, file]);

/** The configs that hold files of their own, from the one at the top, or from each below when there is none. One that only points to others, as Vite's does, holds none. */
const settingsIn = ({ files, read, where }: Repo, ignored: string[]): string[] => {
  const isIgnored = fileIn(where(ignored));
  const below = files.filter((file) => file.endsWith('/tsconfig.json') && !isIgnored(file));
  const starts = read('tsconfig.json') === null && below.length > 0 ? below : ['tsconfig.json'];
  const all = starts.reduce((found: string[], file) => reached(read, found, file), []);
  return all.filter((file) => !/"files"\s*:\s*\[\s*\]/.test(read(file) ?? '') || referencesIn(file, read(file) ?? '').length === 0);
};

const errorIn = (text: string): Finding => {
  const [, file, line, says = text] = /^(?<file>\S[^(\n]*)\((?<line>\d+),\d+\): (?:error )?(?<says>[\s\S]*)$/.exec(text) ?? [];
  return file === undefined ? { says: text } : { file, line: Number(line), says };
};

/** Bun says how many there are first, and then each. */
const errorsIn = (said: string): Finding[] => {
  const found = said.split(/\n(?=\S)/).map(errorIn);
  const placed = found.filter(({ file }) => file !== undefined);
  return placed.length > 0 ? placed : found;
};

/** An error by its place and its number: under other settings it may be worded another way. */
const placeOf = ({ file = '', line = 0, says }: Finding): string => `${file}:${line}:${/^TS\d+/.exec(says)?.[0] ?? says}`;

/** In a package that is installed as it was written: its own settings are for its people to choose. */
const isInstalled = ({ file = '' }: Finding): boolean => /(?:^|\/)node_modules\//.test(file);

/** What Bun finds in the files of one config. It saves no results, since those would end up among the project's files. */
const errorsWith = async (root: string, config: string[], flags: string[]): Promise<Finding[]> => {
  const { ok, said } = await runBun(
    ['check', '--no-script', '--no-pretty', '--all', '--composite', 'false', '--incremental', 'false', ...config, ...flags],
    root,
  );
  return ok ? [] : errorsIn(said);
};

/** The files that some settings of the project take in, from its root. Types of any other are read by looser settings than these. */
export const typedFiles = async (project: Project): Promise<Set<string>> => {
  const { repo } = project;
  const [ignored, root] = [ignoredIn(project), realpathSync(repo.root)];
  const isIgnored = fileIn(repo.where(ignored));
  // Those nothing points to as well: the linter reads each file by the nearest.
  const below = repo.files.filter((file) => file.endsWith('/tsconfig.json') && !isIgnored(file));
  const configs = [...new Set([...settingsIn(repo, ignored), ...below])].filter((file) => repo.read(file) !== null);
  const said = await Promise.all(configs.map(async (file) => runBun(['check', '--no-script', '--project', file, '--listFilesOnly'], repo.root)));
  const lines = said.flatMap((one) => one.said.split('\n')).filter((line) => isAbsolute(line));
  return new Set(lines.map((line) => relative(root, line)));
};

export const check: Tool = {
  name: 'bun check',
  job: 'types',
  finds: async (project) => {
    const { root, read } = project.repo;
    const found: { own: Finding[]; strict: Finding[] }[] = [];
    // One config after another, since each takes all the computer has.
    for (const file of settingsIn(project.repo, ignoredIn(project))) {
      const config = read(file) === null ? [] : ['--project', file];
      const loose = looseIn(file, read).map((name) => `--${name}`);
      // By the project's own settings, and by strict ones beside them: its files and its build stay as they are.
      const [own, strict] = await Promise.all([errorsWith(root, config, []), loose.length > 0 ? errorsWith(root, config, loose) : []]);
      // A comment that expects an error only strict settings find is of use all the same.
      const isExpected = (error: Finding) => loose.length > 0 && error.says.startsWith('TS2578') && !strict.some((one) => placeOf(one) === placeOf(error));
      found.push({ own: own.filter((error) => !isExpected(error)), strict });
    }
    const own = found.flatMap((one) => one.own);
    const known = new Set(own.map(placeOf));
    const strict = found.flatMap((one) => one.strict).filter((error) => !isInstalled(error) && !known.has(placeOf(error)));
    return [...own, ...strict.map((error) => ({ ...error, rule: STRICTER }))];
  },
  begin: (root) => {
    const file = join(root, 'tsconfig.json');
    if (existsSync(file)) {
      writeFileSync(file, madeStrict(readFileSync(file, 'utf8')));
    }
  },
};
