import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { AffectedTests } from '../../engine/types';
import { runBun } from './runBun';

/** Runs the tests, and answers with what Bun wrote of them in JUnit's format too: empty when there was none to run. */
export const runTests = async (args: string[], root: string, stop?: AbortSignal): Promise<{ ok: boolean; said: string; seconds: number; report: string }> => {
  const folder = mkdtempSync(join(tmpdir(), 'tenets-tests-'));
  const file = join(folder, 'report.xml');
  try {
    const start = performance.now();
    const { ok, said } = await runBun(['test', ...args, '--pass-with-no-tests', '--reporter=junit', `--reporter-outfile=${file}`], root, stop);
    return { ok, said, seconds: (performance.now() - start) / 1000, report: existsSync(file) ? readFileSync(file, 'utf8') : '' };
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
};

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
const unescaped = (text: string): string => text.replace(/&(amp|lt|gt|quot|apos);/g, (whole, name: string) => ENTITIES[name] ?? whole);

/** A name as a shell takes it: as it is, whatever is in it. */
const quoted = (name: string): string => `'${name.replaceAll("'", `'\\''`)}'`;

export const affectedSince = async (root: string, base: string, stop: AbortSignal): Promise<AffectedTests> => {
  const { ok, said, seconds, report } = await runTests([`--changed=${base}`], root, stop);
  if (stop.aborted) throw new Error('The tests of this change take longer than the time there is to try them out');
  if (!ok) throw new Error(`The tests have to pass before anything is broken on purpose:\n${said.slice(-1500)}`);
  const files = [...new Set([...report.matchAll(/<testcase [^>]*\bfile="([^"]*)"/g)].map(([, file = '']) => unescaped(file)))];
  return { files, seconds, command: `bun test --bail ${files.map((file) => quoted(`./${file}`)).join(' ')}` };
};
