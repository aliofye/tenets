import { describe, expect, it, vi } from 'bun:test';
import { existsSync, mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { startTied, stopTied } from './tied';

const isRunning = (pid: number): boolean => {
  try {
    return process.kill(pid, 0);
  } catch {
    return false;
  }
};

/** A command that starts another and waits on it, as `bun run dev` does, and the process it started. */
const starting = async (ending: string) => {
  const cwd = mkdtempSync(join(tmpdir(), 'tenets-'));
  const child = startTied(['/bin/sh', '-c', `sleep 30 & echo $! > started; ${ending}`], { cwd, env: process.env, output: 'ignore' });
  const file = join(cwd, 'started');
  await vi.waitFor(() => expect(existsSync(file) && readFileSync(file, 'utf8')).toMatch(/\d/));
  return { child, inner: Number(readFileSync(file, 'utf8')) };
};

describe('startTied', () => {
  it('stops the command and what it started once the app lets go', async () => {
    const { child, inner } = await starting('wait');
    expect(isRunning(inner)).toBe(true);
    stopTied(child);
    await vi.waitFor(() => expect(isRunning(inner)).toBe(false));
  });

  it('says when the command ends by itself, and stops the rest of it', async () => {
    const { child, inner } = await starting('exit 1');
    await vi.waitFor(() => expect(child.exitCode ?? child.signalCode).not.toBeNull());
    await vi.waitFor(() => expect(isRunning(inner)).toBe(false));
    stopTied(child);
  });
});
