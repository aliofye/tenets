import { spawn } from 'node:child_process';
import type { ChildProcess } from 'node:child_process';
import { delimiter, dirname, join } from 'node:path';

/** The folders above `folder`, itself first. */
const upFrom = (folder: string): string[] => (dirname(folder) === folder ? [folder] : [folder, ...upFrom(dirname(folder))]);

/** Where a command is looked for: the project's own tools, then the ones Tenets brings, then the computer's. */
const toolsPath = (cwd: string): string =>
  [...[cwd, ...upFrom(join(import.meta.dirname, '..'))].map((folder) => join(folder, 'node_modules/.bin')), process.env.PATH ?? ''].join(delimiter);

/** Whether nothing was left to end. macOS says EPERM of a group whose every process has ended and waits to be cleared. */
const hasEnded = (error: unknown): boolean => error instanceof Error && 'code' in error && (error.code === 'ESRCH' || error.code === 'EPERM');

/** Ends a command and whatever it started, which a group of its own holds together. */
const killAll = ({ pid }: ChildProcess) => {
  try {
    if (pid !== undefined) {
      process.kill(-pid, 'SIGKILL');
    }
  } catch (error) {
    if (!hasEnded(error)) {
      throw error;
    }
  }
};

/** Runs a command with the project's tools, and answers with whether it worked and what it said. `stop` ends it, with all it started. */
export const runTool = async ([command = '', ...args]: string[], cwd: string, stop?: AbortSignal): Promise<{ ok: boolean; said: string }> =>
  new Promise((resolve) => {
    if (stop?.aborted === true) {
      resolve({ ok: false, said: 'stopped before it began' });
      return;
    }
    const child = spawn(command, args, {
      cwd,
      env: { ...process.env, PATH: toolsPath(cwd) },
      stdio: ['ignore', 'pipe', 'pipe'],
      detached: stop !== undefined,
    });
    const end = () => {
      killAll(child);
    };
    stop?.addEventListener('abort', end, { once: true });
    const said: Buffer[] = [];
    for (const stream of [child.stdout, child.stderr]) {
      stream.on('data', (part: Buffer) => {
        said.push(part);
      });
    }
    child.on('error', (error) => {
      resolve({ ok: false, said: error.message });
    });
    child.on('close', (code) => {
      stop?.removeEventListener('abort', end);
      resolve({ ok: code === 0, said: Buffer.concat(said).toString().trim() || `stopped with code ${code ?? 'none'}` });
    });
  });
