import { readFileSync, writeFileSync } from 'node:fs';
import { fieldsOf } from '../engine/json';
import { withNeeds } from '../engine/project';
import { runTool } from '../engine/runTool';
import { PACKS } from '../packs/all';
import { bump } from './bump';

// Moves Tenets to the newest version of each tool it runs, one tool at a time. One that breaks a check or misses an example
// goes back to the version it had, and what it broke is shown.

const FILES = ['package.json', 'bun.lock'];
const QUICK = ['bun', 'cli.ts', 'check', '--quick'];
/** The examples of the tenets, and what each tool has to do. */
const SAMPLES = ['bun', 'run', 'test', 'packs', 'tools'];

const newest = async (name: string): Promise<[string, string]> => {
  const response = await fetch(`https://registry.npmjs.org/${name}/latest`);
  if (!response.ok) {
    throw new Error(`npm did not say what the newest ${name} is: ${response.status}`);
  }
  const { version } = fieldsOf(await response.json());
  if (typeof version !== 'string') {
    throw new TypeError(`npm named no version of ${name}`);
  }
  return [name, version];
};

/** What is wrong with Tenets as it is now, or nothing. */
const problems = async (commands: string[][]): Promise<string> => {
  const results = await Promise.all(commands.map(async (command) => runTool(command, process.cwd())));
  return results.flatMap(({ ok, said }) => (ok ? [] : [said])).join('\n\n');
};

/** Tries the newest version of these packages, which go together, and answers whether Tenets is up to date with them. */
const freshen = async (packages: string[]): Promise<boolean> => {
  const before = FILES.map((file) => ({ file, text: readFileSync(file, 'utf8') }));
  const { text, changes } = bump(before[0]?.text ?? '', Object.fromEntries(await Promise.all(packages.map(newest))));
  if (changes.length === 0) {
    return true;
  }
  writeFileSync('package.json', text);
  const installed = await runTool(['bun', 'install'], process.cwd());
  const wrong = installed.ok ? await problems([QUICK, SAMPLES]) : installed.said;
  console.log(`${wrong ? '✗' : '✓'} ${changes.join(', ')}`);
  if (!wrong) {
    return true;
  }
  console.log(`\n${wrong.replaceAll(/^/gm, '    ')}\n`);
  for (const { file, text: was } of before) {
    writeFileSync(file, was);
  }
  await runTool(['bun', 'install'], process.cwd());
  return false;
};

const tools = withNeeds(Object.values(PACKS).map((make) => make()))
  .flatMap((pack) => pack.tools ?? [])
  .flatMap(({ runs }) => (runs ? [runs] : []));
const TYPES = ['@types/node', '@types/bun'];

/** One after another: they share package.json. */
const all = await [...tools, TYPES].reduce<Promise<boolean[]>>(async (before, packages) => [...(await before), await freshen(packages)], Promise.resolve([]));
const wrong = await problems([['bun', 'cli.ts', 'check']]);
console.log(wrong || (all.every(Boolean) ? '\nEverything is at its newest, and every check holds' : '\nThe rest is at its newest, and every check holds'));
if (wrong || all.includes(false)) {
  process.exitCode = 1;
}
