import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { fieldsIn, textsOf } from '../engine/json';
import { runtime } from '../engine/runtime';
import type { Tool } from '../engine/types';
import { withEntry } from './packageFile';

interface Package {
  name?: string;
  private?: boolean;
  type?: string;
  version?: string;
  scripts?: Record<string, string>;
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
}

const REPO = 'aliofye/tenets';
/** How each package manager installs what package.json names, by the lock file it leaves; Bun when there is none. */
const MANAGERS: [string, string[]][] = [
  ['pnpm-lock.yaml', ['pnpm', 'install', '--no-frozen-lockfile']],
  ['yarn.lock', ['yarn', 'install']],
  ['package-lock.json', ['npm', 'install']],
];
/** Has an install bring what Tenets has here up to date, and go on without when Tenets is gone. */
export const PREPARE = 'tenets link || true';
const SCRIPTS = {
  check: 'tenets check',
  format: 'tenets format',
  guide: 'tenets guide',
  prepare: PREPARE,
};
export const readPackage = (folder: string): Package => {
  const found = fieldsIn(readFileSync(join(folder, 'package.json'), 'utf8'));
  const groups = ['scripts', 'dependencies', 'devDependencies'].filter((name) => name in found);
  return { ...found, ...Object.fromEntries(groups.map((name) => [name, textsOf(found[name])])) };
};

const writePackage = (folder: string, found: Package) => {
  writeFileSync(join(folder, 'package.json'), `${JSON.stringify(found, null, 2)}\n`);
};

export const run = ([command = '', ...args]: string[], cwd: string): string => execFileSync(command, args, { cwd, encoding: 'utf8' }).trim();

/** Has Bun make the package.json and tsconfig.json a project lacks: its own defaults, so none are kept here. */
export const startPackage = (root: string) => {
  if (['package.json', 'tsconfig.json'].every((file) => existsSync(join(root, file)))) {
    return;
  }
  const isNew = !existsSync(join(root, 'package.json'));
  run(['bun', 'init', '--yes', '--minimal'], root);
  // Its smallest package.json has no name, and leaves modules to be guessed at.
  if (isNew) {
    writePackage(root, { name: basename(root), private: true, type: 'module', ...readPackage(root) });
  }
};

export const NAME = '@aliofye/tenets';

/** Changes package.json and nothing but what was asked, so the rest stays as its people wrote it. */
export const changePackage = (root: string, change: (text: string) => string): boolean => {
  const file = join(root, 'package.json');
  const text = readFileSync(file, 'utf8');
  const now = change(text);
  if (now !== text) {
    writeFileSync(file, now);
  }
  return now !== text;
};

/** Adds the scripts the project lacks to its package.json: Tenets', and in a new project its tools' too. */
export const addScripts = (root: string, tools: Tool[]) => {
  const { scripts = {} } = readPackage(root);
  const theirs = Object.fromEntries(tools.flatMap((tool) => Object.entries(tool.scripts ?? {})));
  const missing = Object.entries({ ...SCRIPTS, ...theirs }).filter(([name]) => !(name in scripts));
  changePackage(root, (text) => missing.reduce((found, entry) => withEntry(found, 'scripts', entry), text));
};

/** How the project's own package manager installs, which has to be there before anything changes. */
export const installerOf = (root: string): string[] => {
  const [, install] = MANAGERS.find(([lock]) => existsSync(join(root, lock))) ?? ['', ['bun', 'install']];
  const [manager = ''] = install;
  if (runtime().which(manager) === null) {
    throw new Error(
      `This project installs its packages with ${manager}, by its lock file, and ${manager} is not on this computer: install it, and run this again`,
    );
  }
  return install;
};

/** Installs what package.json names now. */
export const installPackages = (root: string) => run(installerOf(root), root);

export const version = (): string => `v${readPackage(join(import.meta.dirname, '..')).version ?? ''}`;

/** Where a project gets Tenets from. TENETS_FROM names another place, to try a change to Tenets before it is out. */
const ownSpec = (tag: string): string => process.env.TENETS_FROM ?? `github:${REPO}#${tag}`;

/** Names this version of Tenets in package.json, and installs it. */
const setOwn = (root: string, tag: string) => {
  const group = NAME in (readPackage(root).dependencies ?? {}) ? 'dependencies' : 'devDependencies';
  console.log(`Installing ${ownSpec(tag)}`);
  changePackage(root, (text) => withEntry(text, group, [NAME, ownSpec(tag)]));
  installPackages(root);
};

/** Installs Tenets, and in a new project what its tools need. */
export const install = (root: string, tools: Tool[]) => {
  const { dependencies, devDependencies } = readPackage(root);
  const there = { ...dependencies, ...devDependencies };
  // A new project has no other package manager yet, and takes the newest of each.
  const missing = tools.flatMap(({ packages = [] }) => packages).filter((name) => !(name in there));
  if (missing.length > 0) {
    run(['bun', 'add', '-D', ...missing], root);
  }
  if (!(NAME in there)) {
    setOwn(root, version());
  }
};

/** Moves the project to the newest version of Tenets, and shows what its tenets find there now. */
export const update = (root: string) => {
  const tags = run(['git', 'ls-remote', '--tags', '--refs', '--sort=-v:refname', `https://github.com/${REPO}.git`, 'v*'], root);
  const newest = /refs\/tags\/(?<tag>v\S+)/.exec(tags)?.groups?.tag;
  if (newest === undefined) {
    throw new Error('Tenets has no released version');
  }
  // Read before installing, which replaces this very package.
  const before = version();
  if (newest === before) {
    console.log(`Tenets is up to date, at ${newest}`);
    return;
  }
  setOwn(root, newest);
  // By the version just installed, which may bring guides, skills and settings this one doesn't know.
  const own = 'node_modules/.bin/tenets';
  const linked = run([own, 'link'], root);
  if (linked) {
    console.log(linked);
  }
  console.log(`Tenets went from ${before} to ${newest}. What changed: https://github.com/${REPO}/blob/${newest}/CHANGELOG.md\n\nWhat it finds here now:\n`);
  const { status } = spawnSync(own, ['check'], { cwd: root, stdio: 'inherit' });
  if (status === 0) {
    return;
  }
  console.log('\nFix these. `bun lint --fix -c node_modules/.tenets/lint.json` puts right what it can, and `bunx tenets format` lays it out');
};
