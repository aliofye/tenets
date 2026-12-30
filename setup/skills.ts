import { existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, readlinkSync, realpathSync, rmSync, symlinkSync } from 'node:fs';
import { basename, dirname, join, relative } from 'node:path';
import type { Pack } from '../engine/types';

/** Where agent tools look for a project's skills: most in the first, and Claude Code in the second. */
const SHARED = '.agents/skills';
const CLAUDE = '.claude/skills';

/** The package a folder is in: the nearest one above it with a package.json. */
const packageOf = (folder: string): string => (existsSync(join(folder, 'package.json')) || dirname(folder) === folder ? folder : packageOf(dirname(folder)));

const link = (path: string, target: string) => {
  const found = lstatSync(path, { throwIfNoEntry: false });
  // A link that leads nowhere is one of ours from before: a pack moved its skill.
  const isLost = found?.isSymbolicLink() === true && !existsSync(path) && readlinkSync(path).includes('node_modules');
  if (isLost) rmSync(path);
  // Found through `.claude/skills` too, when that is itself a link to the shared folder.
  if (found && !isLost) return;
  mkdirSync(dirname(path), { recursive: true });
  symlinkSync(target, path);
};

/** The skills a pack brings, by where the project finds its package: in node_modules, or in the project itself. */
const skillsOf = (root: string, { directory }: Pack): string[] => {
  const skills = directory === undefined ? '' : join(directory, 'skills');
  if (!existsSync(skills)) return [];
  const home = packageOf(realpathSync(skills));
  // eslint-disable-next-line typescript/no-unsafe-type-assertion -- the one part of package.json that is read.
  const { name } = JSON.parse(readFileSync(join(home, 'package.json'), 'utf8')) as { name: string };
  const from = home === realpathSync(root) ? '' : join('node_modules', name);
  return readdirSync(skills).map((skill) => join(from, relative(home, realpathSync(skills)), skill));
};

/**
 * Gives the project's agents the skills of its packs: as links to the pack, so an update improves them. A skill of the
 * project's own by the same name stays.
 */
export const linkSkills = (root: string, packs: Pack[]) => {
  for (const skill of packs.flatMap((pack) => skillsOf(root, pack))) {
    const name = basename(skill);
    link(join(root, SHARED, name), join('../..', skill));
    link(join(root, CLAUDE, name), join('../..', SHARED, name));
  }
};
