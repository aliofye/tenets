import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import type { App, Part } from './types';

type Package = {
  name?: string;
  private?: boolean;
  type?: string;
  version?: string;
  scripts?: Record<string, string>;
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
};

const REPO = 'aliofye/seed';
/** How each package manager adds a package, by the lock file it leaves; Bun when there is none. */
const MANAGERS: [string, string[]][] = [
  ['pnpm-lock.yaml', ['pnpm', 'add']],
  ['yarn.lock', ['yarn', 'add']],
  ['package-lock.json', ['npm', 'install']],
];
const SCRIPTS = { check: 'seed check', format: 'seed format', guide: 'seed guide', prepare: 'git config core.hooksPath .githooks 2>/dev/null || true' };

// oxlint-disable-next-line typescript/no-unsafe-type-assertion -- package.json's own shape, of which every part is optional.
const readPackage = (folder: string) => JSON.parse(readFileSync(join(folder, 'package.json'), 'utf8')) as Package;

export const run = ([command = '', ...args]: string[], cwd: string): string => execFileSync(command, args, { cwd, encoding: 'utf8' }).trim();

/** Adds the scripts the project lacks to its package.json, making one if there is none. */
export const addScripts = (root: string, apps: App[]) => {
  const found: Package = existsSync(join(root, 'package.json')) ? readPackage(root) : { name: basename(root), private: true, type: 'module' };
  const theirs = Object.fromEntries(apps.flatMap((app) => Object.entries(app.scripts ?? {})));
  const main = apps.find((app) => app.main)?.main;
  writeFileSync(
    join(root, 'package.json'),
    `${JSON.stringify({ ...(main && { main }), ...found, scripts: { ...SCRIPTS, ...theirs, ...found.scripts } }, null, 2)}\n`,
  );
};

/** A package's name without its version: `react@19` and `@types/node@26` are `react` and `@types/node`. */
const nameOf = (spec: string) => spec.replace(/(?<=.)@.*$/, '');

const addPackages = (root: string, packages: string[], dev: boolean) => {
  const { dependencies, devDependencies } = readPackage(root);
  const missing = packages.filter((spec) => !(nameOf(spec) in { ...dependencies, ...devDependencies }));
  if (missing.length === 0) return;
  const [, add] = MANAGERS.find(([lock]) => existsSync(join(root, lock))) ?? ['', ['bun', 'add']];
  console.log(`Installing ${missing.join(', ')}`);
  run([...add, ...(dev ? ['-D'] : []), ...missing], root);
};

const version = (): string => `v${readPackage(join(import.meta.dirname, '..')).version ?? ''}`;

/** Where a project gets seed from. SEED_FROM names another place, to try a change to seed before it is out. */
const seedSpec = (tag: string): string => process.env.SEED_FROM ?? `github:${REPO}#${tag}`;

/** Installs seed, what the checks need and what the new apps need, leaving alone what the project has. */
export const install = (root: string, stack: Part[], apps: App[]) => {
  const { devDependencies } = readPackage(root);
  const seed = devDependencies?.['@aliofye/seed'] ? [] : [seedSpec(version())];
  const dev = [...stack, ...apps].flatMap(({ devPackages = [] }) => devPackages);
  addPackages(
    root,
    apps.flatMap(({ packages = [] }) => packages),
    false,
  );
  addPackages(root, [...seed, ...dev], true);
  for (const command of apps.flatMap(({ afterInstall = [] }) => afterInstall)) run(command, root);
};

/** Moves the project to the newest version of seed. */
export const update = (root: string) => {
  const tags = run(['git', 'ls-remote', '--tags', '--refs', '--sort=-v:refname', `https://github.com/${REPO}.git`, 'v*'], root);
  const newest = /refs\/tags\/(v\S+)/.exec(tags)?.[1];
  if (!newest) throw new Error('seed has no released version');
  // Read before installing, which replaces this very package.
  const before = version();
  if (newest === before) return console.log(`seed is up to date, at ${newest}`);
  addPackages(root, [seedSpec(newest)], true);
  return console.log(`seed went from ${before} to ${newest}. See what its rules find now: bun run check`);
};
