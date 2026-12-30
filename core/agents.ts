import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import type { Base } from './types';

const SEED = join(import.meta.dirname, '..');
const START = '<!-- seed: `seed add` writes this part -->';
const END = '<!-- /seed -->';

/** A part's guide, where the project finds it. */
const guideOf = ({ folder }: Base) => join('node_modules/@aliofye/seed', relative(SEED, folder), 'guide.md');

/** What agents read first. The `@` has Claude Code load each guide by itself; others are told to open them. */
export const agentsSection = (stack: Base[]): string => {
  const guides = stack.filter(({ folder }) => existsSync(join(folder, 'guide.md'))).map((base) => `- ${base.name}: @${guideOf(base)}`);
  return [
    START,
    '## How code is written here',
    '',
    '**Read these guides before you plan or write code.** They say where code goes and how it is split, and checks hold you to much of it:',
    '',
    ...guides,
    '',
    '`docs/architecture.md`, if there is one, says what this project decided for itself, and `seed.config.ts` holds its own rules.',
    '',
    '**To start an app, or take on a new part of the stack,** run `bunx seed setup` and follow what it prints: it names the tool that makes the files, and what to change after.',
    '',
    '**Before you say you are done,** run `bun run format` and `bun run check`. When a check fails, fix the code: change a rule only when the person asks, or the rule is wrong, and say so.',
    END,
  ].join('\n');
};

/** The text with seed's section in it: in place of the one there, or at the end. The rest stays as it was. */
export const withSection = (text: string, section: string): string => {
  const [start, end] = [text.indexOf(START), text.indexOf(END)];
  if (start === -1 || end === -1) return `${text.trimEnd()}\n\n${section}\n`;
  return `${text.slice(0, start)}${section}${text.slice(end + END.length)}`;
};

/** Points the project's agents at the guides of its stack, in AGENTS.md. */
export const tellAgents = (root: string, stack: Base[]) => {
  const file = join(root, 'AGENTS.md');
  writeFileSync(file, withSection(readFileSync(file, 'utf8'), agentsSection(stack)));
};
