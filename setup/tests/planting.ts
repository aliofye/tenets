import { beforeAll, setDefaultTimeout } from 'bun:test';
import { spawn } from 'node:child_process';
import { mkdtempSync, realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// Plants real projects, packages and all, so it needs the network the first time.
const PACKAGE = join(import.meta.dirname, '../..');
export const home = realpathSync(mkdtempSync(join(tmpdir(), 'tenets-')));
const packed = join(home, `tenets-${process.pid}.tgz`);

export const run = async (cwd: string, ...[command = '', ...args]: string[]): Promise<{ ok: boolean; said: string }> =>
  new Promise((resolve) => {
    const child = spawn(command, args, { cwd, env: { ...process.env, TENETS_FROM: packed }, stdio: ['ignore', 'pipe', 'pipe'] });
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
      resolve({ ok: code === 0, said: Buffer.concat(said).toString() });
    });
  });
export const tenets = async (cwd: string, ...args: string[]) => run(cwd, 'bun', join(PACKAGE, 'cli.ts'), ...args);

/** Packs Tenets as it is now, for the tests of this file to install. */
export const packsTenets = () => {
  setDefaultTimeout(120_000);
  beforeAll(async () => {
    const { ok, said } = await run(PACKAGE, 'bun', 'pm', 'pack', '--filename', packed);
    if (!ok) {
      throw new Error(said);
    }
  });
};
