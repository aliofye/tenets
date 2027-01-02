import { existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, readlinkSync, realpathSync, rmSync, symlinkSync } from 'node:fs';
import { basename, dirname, join, relative } from 'node:path';
import { textsOf } from '../engine/json';
import type { Pack } from '../engine/types';

/** Where agent tools look for a project's skills: most in the first, and Claude Code in the second. */
const SHARED = '.agents/skills';
const CLAUDE = '.claude/skills';

/** The package a folder is in: the nearest one above it with a package.json. */
const packageOf = (folder: string): string => (existsSync(join(folder, 'package.json')) || dirname(folder) === folder ? folder : packageOf(dirname(folder)));

/** Puts a link there, unless something is: found through `.claude/skills` too, when that is itself a link to the shared folder. */
const link = (path: string, target: string) => {
  if (existsSync(path) || isLink(path)) {
    return;
  }
  mkdirSync(dirname(path), { recursive: true });
  // From where the folder really is, which may be somewhere else when it is a link.
  symlinkSync(relative(realpathSync(dirname(path)), target), path);
};

/** The skills a pack brings, by where the project finds its package: in node_modules, or in the project itself. */
const skillsOf = (root: string, { directory }: Pack): string[] => {
  const skills = directory === undefined ? '' : join(directory, 'skills');
  if (!existsSync(skills)) {
    return [];
  }
  const home = packageOf(realpathSync(skills));
  const { name = '' } = textsOf(JSON.parse(readFileSync(join(home, 'package.json'), 'utf8')));
  const from = home === realpathSync(root) ? '' : join('node_modules', name);
  return readdirSync(skills).map((skill) => join(from, relative(home, realpathSync(skills)), skill));
};

const isLink = (path: string): boolean => lstatSync(path, { throwIfNoEntry: false })?.isSymbolicLink() === true;

const OURS = 'node_modules/@aliofye/tenets/';

/** The links here that lead to a skill of Tenets, straight or through the shared folder. */
const ourLinks = (root: string): string[] => {
  const linksIn = (folder: string) =>
    existsSync(join(root, folder))
      ? readdirSync(join(root, folder))
          .map((name) => join(root, folder, name))
          .filter(isLink)
      : [];
  const shared = linksIn(SHARED).filter((path) => readlinkSync(path).includes(OURS));
  const names = new Set(shared.map((path) => basename(path)));
  return [...shared, ...linksIn(CLAUDE).filter((path) => readlinkSync(path).includes(SHARED) && names.has(basename(path)))];
};

/**
 * Gives the project's agents the skills of its packs: as links to the pack, so an update improves them. A skill of the
 * project's own by the same name stays, and a link to one a pack no longer has goes.
 */
export const linkSkills = (root: string, packs: Pack[]) => {
  for (const lost of ourLinks(root).filter((path) => !existsSync(path))) {
    rmSync(lost);
  }
  const top = realpathSync(root);
  for (const skill of packs.flatMap((pack) => skillsOf(root, pack))) {
    const name = basename(skill);
    link(join(root, SHARED, name), join(top, skill));
    link(join(root, CLAUDE, name), join(top, SHARED, name));
  }
};

/** Takes the links to Tenets' skills out, and each folder that leaves empty. */
export const unlinkSkills = (root: string) => {
  const links = ourLinks(root);
  for (const path of links) {
    rmSync(path);
  }
  if (links.length === 0) {
    return;
  }
  for (const folder of [SHARED, CLAUDE].flatMap((one) => [one, dirname(one)]).map((one) => join(root, one))) {
    if (existsSync(folder) && readdirSync(folder).length === 0) {
      rmSync(folder, { recursive: true });
    }
  }
};
