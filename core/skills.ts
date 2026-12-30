import { existsSync, lstatSync, mkdirSync, readdirSync, symlinkSync } from 'node:fs';
import { basename, dirname, join, relative } from 'node:path';
import type { Base } from './types';

const PACKAGE = join(import.meta.dirname, '..');
/** Where agent tools look for a project's skills: most in the first, and Claude Code in the second. */
const SHARED = '.agents/skills';
const CLAUDE = '.claude/skills';

/** Whether something is at `path`, be it a link to nothing yet. */
const isThere = (path: string): boolean => lstatSync(path, { throwIfNoEntry: false }) !== undefined;

const link = (path: string, target: string) => {
  // Found through `.claude/skills` too, when that is itself a link to the shared folder.
  if (isThere(path)) return;
  mkdirSync(dirname(path), { recursive: true });
  symlinkSync(target, path);
};

const skillsOf = ({ folder }: Base): string[] => {
  const skills = join(folder, 'skills');
  return existsSync(skills) ? readdirSync(skills).map((name) => join('node_modules/@aliofye/tenets', relative(PACKAGE, skills), name)) : [];
};

/**
 * Gives the project's agents the skills of its stack: as links to this package, so an update improves them. A skill of
 * the project's own by the same name stays.
 */
export const linkSkills = (root: string, stack: Base[]) => {
  for (const skill of stack.flatMap(skillsOf)) {
    const name = basename(skill);
    link(join(root, SHARED, name), join('../..', skill));
    link(join(root, CLAUDE, name), join('../..', SHARED, name));
  }
};
