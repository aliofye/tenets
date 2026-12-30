#!/usr/bin/env bun
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { check, runTool } from './core/check';
import { copyHelper, helperList } from './core/copy';
import { update } from './core/install';
import { link, plant } from './core/plant';
import { loadProject, unlisted, withNeeds } from './core/project';
import type { Base } from './core/types';
import { STACK } from './stack';
import { checkCommitMsg } from './stack/git/commitMsg';
import { perf } from './stack/performance/perf';

const root = process.cwd();

const listed = (stack: Base[]): string => stack.map(({ name, about }) => `  ${name.padEnd(14)} ${about}`).join('\n');

const help = () =>
  console.log(`tenets: your usual setup for a new project, and the checks that keep it good.

  tenets new <folder> <name…>    Start a project
  tenets add <name…>             Add to the project in this folder
  tenets check [--quick]         Run every check, or only the quick ones, as a commit does
  tenets format                  Lay out every file
  tenets perf                    Run the built app and hold it to its budgets
  tenets guide                   How to write code here, for people and agents
  tenets setup [name…]           Which tools make the app, and what to change after
  tenets copy [name] [folder]    Give the project a helper, as code of its own
  tenets link                    Point its settings, agents and skills here again
  tenets update                  Move to the newest version

Stack:
${listed(STACK.filter(({ job }) => !job))}

Tools it brings, each with one job another could take over:
${listed(STACK.filter(({ job }) => job))}`);

const format = async () => {
  const { stack } = await loadProject(process.cwd());
  const results = await Promise.all(stack.flatMap((base) => (base.format ? [runTool(base.format)] : [])));
  for (const { said } of results.filter(({ ok }) => !ok)) console.error(said);
  if (results.some(({ ok }) => !ok)) process.exitCode = 1;
};

const start = async ([folder, ...stack]: string[]) => {
  if (!folder || stack.length === 0) return help();
  const target = resolve(folder);
  plant(target, stack, true);
  process.chdir(target);
  await format();
  return console.log(`\n${target} has its rules and checks. To make the app, open your agent there and say: Run \`bunx tenets setup\` and follow it`);
};

const add = async (stack: string[]) => {
  if (stack.length === 0) return help();
  const kept = plant(root, stack, false);
  if (kept.length > 0) {
    console.log(`Already there, so left as they were: ${kept.join(', ')}`);
    console.log('AGENTS.md has one new section, which points at the guides. Hooks of your own can run `tenets check --quick` and `tenets commit-msg`.');
  }
  return console.log(
    `\nLay the files out with \`bun run format\`, and see what the rules find with \`bun run check\`. For one the project doesn't have yet: bunx tenets setup ${stack.join(' ')}`,
  );
};

/** Prints this file of each part of the stack, or of the parts named. */
const print = async (name: string, asked: string[] = []) => {
  const stack = asked.length > 0 ? withNeeds(asked).filter((base) => asked.includes(base.name)) : (await loadProject(root)).stack;
  const files = stack.map(({ folder }) => join(folder, name)).filter((file) => existsSync(file));
  console.log(files.map((file) => readFileSync(file, 'utf8').trim()).join('\n\n'));
};

/** Prints the guides of the stack, then the rules the project made for itself. */
const guide = async () => {
  await print('guide.md');
  const { rules = [] } = (await loadProject(root)).config;
  if (rules.length > 0) console.log(`\n# This project's own rules\n\n${rules.map(({ name, why }) => `- **${name}.** ${why}`).join('\n')}`);
};

const COMMANDS: Record<string, (args: string[]) => unknown> = {
  new: start,
  add,
  check: async (args) => {
    const project = await loadProject(root);
    if (!(await check(project, args.includes('--quick')))) process.exitCode = 1;
    const found = unlisted(root, project.stack);
    if (found.length > 0) console.log(`This project uses ${found.join(' and ')}, which its stack doesn't name yet: bunx tenets add ${found.join(' ')}`);
  },
  format,
  perf: async () => {
    if (!(await perf((await loadProject(root)).config.perf, root))) process.exitCode = 1;
  },
  guide,
  link: async () => {
    const changed = link(root, (await loadProject(root)).stack);
    if (changed.length > 0) console.log(`Changed: ${changed.join(', ')}`);
  },
  setup: (args) => print('setup.md', args),
  copy: ([helper, folder]) => {
    if (!helper) return console.log(`Helpers to copy, with the folder each goes to unless you name another:\n${helperList()}`);
    const { wrote, kept } = copyHelper(root, helper, folder);
    if (kept.length > 0) console.log(`Already there, so left as they were: ${kept.join(', ')}`);
    return console.log(wrote.length > 0 ? `Yours from now on: ${wrote.join(', ')}` : 'Nothing to copy');
  },
  update: () => update(root),
  'commit-msg': ([file]) => checkCommitMsg(file),
};

const [name = '', ...args] = process.argv.slice(2);
try {
  await (COMMANDS[name] ?? help)(args);
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
