import { spawn } from 'node:child_process';
import { delimiter, dirname, join } from 'node:path';

/** The folders above `folder`, itself first. */
const upFrom = (folder: string): string[] => (dirname(folder) === folder ? [folder] : [folder, ...upFrom(dirname(folder))]);

/** Where a command is looked for: the project's own tools, then the ones Tenets brings, then the computer's. */
const toolsPath = (cwd: string): string =>
  [cwd, ...upFrom(join(import.meta.dirname, '..'))]
    .map((folder) => join(folder, 'node_modules/.bin'))
    .concat(process.env.PATH ?? '')
    .join(delimiter);

/** Runs a command with the project's tools, and answers with whether it worked and what it said. */
export const runTool = ([command = '', ...args]: string[], cwd: string): Promise<{ ok: boolean; said: string }> =>
  new Promise((resolve) => {
    const child = spawn(command, args, { cwd, env: { ...process.env, PATH: toolsPath(cwd) }, stdio: ['ignore', 'pipe', 'pipe'] });
    const said: Buffer[] = [];
    child.stdout.on('data', (part: Buffer) => said.push(part));
    child.stderr.on('data', (part: Buffer) => said.push(part));
    child.on('error', (error) => resolve({ ok: false, said: error.message }));
    child.on('close', (code) => resolve({ ok: code === 0, said: Buffer.concat(said).toString().trim() || `stopped with code ${code ?? 'none'}` }));
  });
