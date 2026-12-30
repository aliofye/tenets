import { spawn } from 'node:child_process';
import { delimiter, dirname, join } from 'node:path';
import { setImmediate } from 'node:timers/promises';
import { guardsOf } from './project';
import type { Guard, Project } from './types';

/** The folders above `folder`, itself first. */
const upFrom = (folder: string): string[] => (dirname(folder) === folder ? [folder] : [folder, ...upFrom(dirname(folder))]);

/** Where a command is looked for: the project's own tools, then the ones Tenets brings, then the computer's. */
const toolsPath = (): string =>
  [process.cwd(), ...upFrom(join(import.meta.dirname, '..'))]
    .map((folder) => join(folder, 'node_modules/.bin'))
    .concat(process.env.PATH ?? '')
    .join(delimiter);

/** Runs a command with the project's tools, and answers with whether it worked and what it said. */
export const runTool = ([command = '', ...args]: string[], cwd = process.cwd()): Promise<{ ok: boolean; said: string }> =>
  new Promise((resolve) => {
    const child = spawn(command, args, { cwd, env: { ...process.env, PATH: toolsPath() }, stdio: ['ignore', 'pipe', 'pipe'] });
    const said: Buffer[] = [];
    child.stdout.on('data', (part: Buffer) => said.push(part));
    child.stderr.on('data', (part: Buffer) => said.push(part));
    child.on('error', (error) => resolve({ ok: false, said: error.message }));
    child.on('close', (code) => resolve({ ok: code === 0, said: Buffer.concat(said).toString().trim() || `stopped with code ${code ?? 'none'}` }));
  });

/** What a guard found wrong, as text to show, or nothing when all is well. */
const problemsOf = async (guard: Guard): Promise<string> => {
  if ('finds' in guard) return guard.finds().join('\n');
  const { ok, said } = await runTool(guard.command);
  return ok ? '' : said;
};

/** Runs one guard, prints its line, with what is wrong under it, and answers whether it passed. */
const passes = async (guard: Guard): Promise<boolean> => {
  // The rules that read files do so without pausing, so each takes a turn of its own and is timed alone.
  await setImmediate();
  const start = performance.now();
  const problems = await problemsOf(guard);
  const took = `${((performance.now() - start) / 1000).toFixed(1)}s`;
  console.log(`${problems ? '✗' : '✓'} ${guard.name.padEnd(14)} ${guard.keeps.padEnd(76)} ${took.padStart(6)}`);
  if (problems) console.log(`\n${problems.replace(/^/gm, '    ')}\n`);
  return !problems;
};

/** Runs the project's guards, only the quick ones if asked, and answers whether all of them hold. The slow ones wait for the rest: tests can time out on a busy computer. */
export const check = async (project: Project, quickOnly: boolean): Promise<boolean> => {
  const guards = guardsOf(project);
  const quick = await Promise.all(guards.filter(({ slow }) => !slow).map(passes));
  const slow = quickOnly ? [] : await Promise.all(guards.filter((guard) => guard.slow).map(passes));
  const all = [...quick, ...slow];
  const failed = all.filter((passed) => !passed).length;
  console.log(failed ? `\n${failed} of ${all.length} checks failed` : `\nAll ${all.length} checks hold`);
  return failed === 0;
};
