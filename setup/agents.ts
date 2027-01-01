import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { guidesOf, MADE } from '../engine/guide';
import type { Project } from '../engine/types';

const START = '<!-- tenets: `tenets add` writes this part -->';
const END = '<!-- /tenets -->';

/** What agents read first. The `@` has Claude Code load each guide by itself; others are told to open them. */
export const agentsSection = (project: Project): string =>
  [
    START,
    '## How code is written here',
    '',
    '**Read these guides before you plan or write code** (`bun install` makes them, and `bun run guide` prints them). They say where code goes and what it holds to, and checks hold you to each tenet marked ✓. The rest, and those marked ✓ (in part), are read for in review:',
    '',
    ...guidesOf(project).map(({ name }) => `- ${name}: @${MADE}/guide/${name}.md`),
    '',
    '`docs/architecture.md`, if there is one, says what this project decided for itself: read it too.',
    '',
    '**Skills for work that comes back** are in `.agents/skills`, each with when to use it: how to design a change, prototype one, and have one reviewed.',
    '',
    '**To start an app, or take on a new part of the stack,** run `bunx tenets setup` and follow what it prints: it names the tool that makes the files, and what to change after.',
    '',
    '**Tenets checks a commit, and stays out of the way until then.** Write the code, try it with the test you are working on, and commit: no need to run `bun run check` yourself. The commit checks the code, and runs the tests that import what changed. Run `bun run format` before it. When it stops you, fix the code (`bunx tenets explain <tenet>` shows an example): change a tenet only when the person asks, or the tenet is wrong, and say so.',
    '',
    '**When the whole work is finished,** and not at each commit, run `bunx tenets review` once and do what it says, before you push. It lists the tenets that no check can tell whether your diff keeps.',
    '',
    '**If you are not to commit,** run `bunx tenets check --quick` once at the end instead: it is what a commit runs.',
    END,
  ].join('\n');

/** The text with Tenets' section in it: in place of the one there, or at the end. The rest stays as it was. */
export const withSection = (text: string, section: string): string => {
  const [start, end] = [text.indexOf(START), text.indexOf(END)];
  if (start === -1 || end === -1) return `${text.trimEnd()}\n\n${section}\n`;
  return `${text.slice(0, start)}${section}${text.slice(end + END.length)}`;
};

/** Points the project's agents at its guides, in AGENTS.md. */
export const tellAgents = (project: Project) => {
  const file = join(project.repo.root, 'AGENTS.md');
  const text = readFileSync(file, 'utf8');
  const told = withSection(text, agentsSection(project));
  if (told !== text) writeFileSync(file, told);
};
