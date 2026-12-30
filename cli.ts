#!/usr/bin/env bun
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { check, runTool } from './core/check';
import { update } from './core/install';
import { plant } from './core/plant';
import { loadProject, unlisted, withNeeds } from './core/project';
import { STACK } from './stack';
import { checkCommitMsg } from './stack/git/commitMsg';

const root = process.cwd();

const help = () =>
  console.log(`seed: your usual setup for a new project, and the checks that keep it good.

  seed new <folder> <name…>   Start a project
  seed add <name…>            Add to the project in this folder
  seed check [--quick]              Run every check, or only the quick ones, as a commit does
  seed format                       Lay out every file
  seed guide                        How to write code here, for people and agents
  seed setup [name…]                Which tools make the app, and what to change after
  seed update                       Move to the newest version of seed

Stack:
${STACK.map(({ name, about }) => `  ${name.padEnd(14)} ${about}`).join('\n')}`);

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
  return console.log(`\n${target} has its rules and checks. To make the app, open your agent there and say: Run \`bunx seed setup\` and follow it`);
};

const add = async (stack: string[]) => {
  if (stack.length === 0) return help();
  const kept = plant(root, stack, false);
  if (kept.length > 0) {
    console.log(`Already there, so left as they were: ${kept.join(', ')}`);
    console.log('AGENTS.md has one new section, which points at the guides. Hooks of your own can run `seed check --quick` and `seed commit-msg`.');
  }
  return console.log(
    `\nLay the files out with \`bun run format\`, and see what the rules find with \`bun run check\`. For one the project doesn't have yet: bunx seed setup ${stack.join(' ')}`,
  );
};

/** Prints this file of each part of the stack, or of the parts named. */
const print = async (name: string, asked: string[] = []) => {
  const stack = asked.length > 0 ? withNeeds(asked).filter((base) => asked.includes(base.name)) : (await loadProject(root)).stack;
  const files = stack.map(({ folder }) => join(folder, name)).filter((file) => existsSync(file));
  console.log(files.map((file) => readFileSync(file, 'utf8').trim()).join('\n\n'));
};

const COMMANDS: Record<string, (args: string[]) => unknown> = {
  new: start,
  add,
  check: async (args) => {
    const project = await loadProject(root);
    if (!(await check(project, args.includes('--quick')))) process.exitCode = 1;
    const found = unlisted(root, project.stack);
    if (found.length > 0) console.log(`This project uses ${found.join(' and ')}, which its stack doesn't name yet: bunx seed add ${found.join(' ')}`);
  },
  format,
  guide: () => print('guide.md'),
  setup: (args) => print('setup.md', args),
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
