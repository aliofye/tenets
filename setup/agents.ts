import { existsSync, lstatSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { guidesOf, MADE } from '../engine/guide';
import type { Project } from '../engine/types';
import { MARKDOWN, withoutPart, withPart } from './part';

const AGENTS = 'AGENTS.md';
const CLAUDE = 'CLAUDE.md';
/** What an AGENTS.md says that Tenets starts. */
const START = '# AGENTS.md\n\nGuidance for anyone working in this repo, people and agents alike.\n';
/** Claude Code reads only its own file, and follows this to the other. */
const POINTER = `@${AGENTS}`;

/** What agents read first. The `@` has Claude Code load each guide by itself; others are told to open them. */
export const agentsSection = (project: Project): string =>
  [
    '## How code is written here',
    '',
    '**Read these guides before you plan or write code** (an install makes them, and `bunx tenets guide` prints them). They say where code goes and what it holds to, and checks hold you to each tenet marked ✓. The rest, and those marked ✓ (in part), are read for in review:',
    '',
    ...guidesOf(project).map(({ name }) => `- ${name}: @${MADE}/guide/${name}.md`),
    '',
    '`docs/architecture.md`, if there is one, says what this project decided for itself: read it too.',
    '',
    '**Skills for work that comes back** are in `.agents/skills`, each with when to use it: how to design a change, prototype one, and have one reviewed.',
    '',
    '**To start an app, or take on a new part of the stack,** run `bunx tenets setup` and follow what it prints: it names the tool that makes the files, and what to change after.',
    '',
    '**Tenets checks a commit, and stays out of the way until then.** Write the code, try it with the test you are working on, and commit: no need to run `bunx tenets check` yourself. The commit checks the code, and runs the tests that import what changed. Run `bunx tenets format` before it. When it stops you, fix the code (`bunx tenets explain <tenet>` shows an example): change a tenet only when the person asks, or the tenet is wrong, and say so.',
    '',
    '**When the whole work is finished,** and not at each commit, run `bunx tenets review` once and do what it says, before you push. It lists the tenets that no check can tell whether your diff keeps.',
    '',
    '**If you are not to commit,** run `bunx tenets check --quick` once at the end instead: it is what a commit runs.',
  ].join('\n');

const read = (root: string, name: string): string | undefined => (existsSync(join(root, name)) ? readFileSync(join(root, name), 'utf8') : undefined);

/** Points the project's agents at its guides, in AGENTS.md. Answers with that name when someone changed the part that does, which then stays as it is. */
export const tellAgents = (project: Project): string[] => {
  const { root } = project.repo;
  const text = read(root, AGENTS);
  const told = withPart(text ?? START, agentsSection(project), MARKDOWN);
  if (told === undefined) {
    return [AGENTS];
  }
  if (told !== text) {
    writeFileSync(join(root, AGENTS), told);
  }
  return [];
};

/** Whether the two are one file, as where one is a link to the other. */
const isOne = (root: string): boolean =>
  [CLAUDE, AGENTS].every((name) => existsSync(join(root, name))) && realpathSync(join(root, CLAUDE)) === realpathSync(join(root, AGENTS));

/** Has Claude Code read AGENTS.md too, unless its own file brings that in already. Answers with that file when it changed. */
export const tellClaude = (root: string): string[] => {
  // A link that leads nowhere is the project's to mend.
  if (!existsSync(join(root, CLAUDE)) && lstatSync(join(root, CLAUDE), { throwIfNoEntry: false }) !== undefined) {
    return [];
  }
  const text = read(root, CLAUDE) ?? '';
  if (/(?:^|\s)@(?:\.\/)?AGENTS\.md\b/.test(text) || isOne(root)) {
    return [];
  }
  const told = withPart(text, POINTER, MARKDOWN);
  if (told === undefined) {
    return [];
  }
  writeFileSync(join(root, CLAUDE), told);
  return [CLAUDE];
};

/** Takes Tenets' part out of a file, and the file with it when nothing of the project's is left. Answers with its name when someone changed the part. */
const removePart = (root: string, name: string, isEmpty: (text: string) => boolean): string[] => {
  const text = read(root, name);
  const now = text === undefined ? undefined : withoutPart(text, MARKDOWN);
  if (now === undefined) {
    return text === undefined ? [] : [name];
  }
  if (isEmpty(now)) {
    rmSync(join(root, name));
  } else if (now !== text) {
    writeFileSync(join(root, name), now);
  }
  return [];
};

/** Takes out what agents were told. Answers with the files where someone changed that, which stay as they are. */
export const untellAgents = (root: string): string[] => {
  const kept = removePart(root, AGENTS, (text) => text.replaceAll(/\s+/g, ' ').trim() === START.replaceAll(/\s+/g, ' ').trim());
  const isAlone = (text: string) => text.trim() === '' || (text.trim() === POINTER && read(root, AGENTS) === undefined);
  return [...kept, ...removePart(root, CLAUDE, isAlone)];
};
