import { spawnSync } from 'node:child_process';
import { existsSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { BASELINE } from '../engine/baseline';
import { MADE } from '../engine/guide';
import { untellAgents } from './agents';
import { removeHooks } from './hooks';
import { changePackage, installerOf, installPackages, NAME, PREPARE, readPackage } from './install';
import { OLD_PREPARES } from './migrations';
import { withoutEntry } from './packageFile';
import { unlinkSkills } from './skills';

const CONFIG = 'tenets.config.ts';
/** A script that does nothing but call Tenets. */
const isOurs = (script: string): boolean => [PREPARE, ...OLD_PREPARES].includes(script) || /^(?:bunx |npx )?tenets [\w -]+$/.test(script);
const COMMANDS = ['check', 'format', 'guide', 'link', 'review', 'rules', 'baseline', 'update', 'test', 'list', 'explain'];
/** The scripts a package manager runs by itself, where a command that is gone fails each install. */
const AT_INSTALL = new Set(['preinstall', 'install', 'postinstall', 'preprepare', 'prepare', 'postprepare']);
/** What still calls Tenets, names one of its lint rules, or imports it. */
const MENTIONS = String.raw`@aliofye/tenets|\.bin/tenets|(bunx|npx) tenets|tenets\.config|(eslint|oxlint)-disable.* tenets/|["&|;] *tenets (${COMMANDS.join('|')})`;

const git = (root: string, args: string[]): string => spawnSync('git', args, { cwd: root, encoding: 'utf8' }).stdout.trim();

/** What the project decided for itself is in these, so git has to have them before they go. */
const unsaved = (root: string): string[] =>
  git(root, ['status', '--porcelain', '--untracked-files=all', '--ignored', '--', CONFIG, BASELINE])
    .split('\n')
    .filter(Boolean)
    .map((line) => line.trim().replace(/^\S+\s+/, ''));

/** Takes the scripts and the package out of package.json. Answers whether the package was in there. */
const removePackage = (root: string): boolean => {
  const { scripts = {} } = readPackage(root);
  const names = Object.entries(scripts).flatMap(([name, command]) => (isOurs(command) ? [name] : []));
  changePackage(root, (text) => names.reduce((found, name) => withoutEntry(found, 'scripts', name), text));
  const isNamed = changePackage(root, (text) => ['dependencies', 'devDependencies'].reduce((found, group) => withoutEntry(found, group, NAME), text));
  return isNamed;
};

/** The scripts of an install that would fail without Tenets: they call it among other things, or a script that goes with it. */
const brokenIn = (root: string): string[] => {
  const scripts = Object.entries(readPackage(root).scripts ?? {});
  const gone = scripts.filter(([, script]) => isOurs(script)).map(([name]) => name);
  const fails = (script: string) =>
    /\btenets (?![^&;|]*\|\| true)/.test(script) ||
    gone.some((name) => new RegExp(`\\b(?:run|yarn|pnpm) ${name}(?![\\w:-])(?![^&;|]*\\|\\| true)`).test(script));
  return scripts.flatMap(([name, script]) => (AT_INSTALL.has(name) && !isOurs(script) && fails(script) ? [name] : []));
};

/** What someone has to know or do after: where a part of Tenets is theirs, and what still speaks of it. */
const told = (root: string, changed: string[]) => {
  console.log('Tenets is out of this project. Look at the change, and commit it');
  if (changed.length > 0) {
    console.log(`\nIts part of these was changed here, so it stays. Take it out yourself: ${changed.join(', ')}`);
  }
  const mentions = git(root, ['grep', '--untracked', '-nIE', MENTIONS, '--', '.', ':!*.lock', ':!*lock.json', ':!*lock.yaml', ':!CHANGELOG*']);
  if (mentions) {
    console.log(`\nThese still name it, and are yours:\n${mentions.replaceAll(/^/gm, '  ')}`);
  }
};

/** Takes Tenets out of a project, and leaves what the project made its own. Nothing of the config is read, so it also works when that is broken. */
export const remove = (root: string, isForced: boolean) => {
  if (!existsSync(join(root, CONFIG))) {
    throw new Error('There is no tenets.config.ts here: run this at the top of a project that has Tenets');
  }
  const lost = isForced ? [] : unsaved(root);
  if (lost.length > 0) {
    throw new Error(`${lost.join(' and ')} would be gone for good, as git does not have it as it is now. Commit it first, or run \`tenets remove --force\``);
  }
  const broken = brokenIn(root);
  if (broken.length > 0) {
    throw new Error(`An install would fail without Tenets: take the call to it out of ${broken.join(' and ')} in package.json, and run this again`);
  }
  installerOf(root);
  const changed = [...untellAgents(root), ...removeHooks(root)];
  unlinkSkills(root);
  for (const file of [CONFIG, BASELINE, MADE]) {
    rmSync(join(root, file), { recursive: true, force: true });
  }
  const isNamed = removePackage(root);
  told(root, changed);
  if (isNamed) {
    installPackages(root);
  }
};
