#!/usr/bin/env bun
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { check, runTool } from './core/check';
import { update } from './core/install';
import { plant } from './core/plant';
import { loadProject } from './core/project';
import { STACK } from './stack';
import { checkCommitMsg } from './stack/git/commitMsg';

const root = process.cwd();

const help = () =>
  console.log(`seed: your usual setup for a new project, and the checks that keep it good.

  seed new <folder> <part…>   Start a project
  seed add <part…>            Add to the project in this folder
  seed check [--quick]              Run every check, or only the quick ones, as a commit does
  seed format                       Lay out every file
  seed guide                        How to write code here, for people and agents
  seed update                       Move to the newest version of seed

Stack:
${STACK.map(({ name, about }) => `  ${name.padEnd(14)} ${about}`).join('\n')}`);

const format = async () => {
  const { stack } = await loadProject(process.cwd());
  const results = await Promise.all(stack.flatMap((part) => (part.format ? [runTool(part.format)] : [])));
  for (const { said } of results.filter(({ ok }) => !ok)) console.error(said);
  if (results.some(({ ok }) => !ok)) process.exitCode = 1;
};

const start = async ([folder, ...stack]: string[]) => {
  if (!folder || stack.length === 0) return help();
  const target = resolve(folder);
  plant(target, stack, true);
  process.chdir(target);
  await format();
  return console.log(`\n${target} is ready. Go there and run: bun run check`);
};

const add = async (stack: string[]) => {
  if (stack.length === 0) return help();
  const kept = plant(root, stack, false);
  if (kept.length > 0) {
    console.log(`Already there, so left as they were: ${kept.join(', ')}`);
    console.log("To use seed's there too, have AGENTS.md say to run `bun run guide`, and the hooks run `seed check --quick` and `seed commit-msg`.");
  }
  return console.log('\nLay the files out with `bun run format`, and see what the rules find with `bun run check`.');
};

const guide = async () => {
  const { stack } = await loadProject(root);
  const guides = stack.map(({ folder }) => join(folder, 'guide.md')).filter((file) => existsSync(file));
  console.log(guides.map((file) => readFileSync(file, 'utf8').trim()).join('\n\n'));
};

const COMMANDS: Record<string, (args: string[]) => unknown> = {
  new: start,
  add,
  check: async (args) => {
    if (!(await check(await loadProject(root), args.includes('--quick')))) process.exitCode = 1;
  },
  format,
  guide,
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
