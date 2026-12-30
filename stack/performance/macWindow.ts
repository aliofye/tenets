import { type ChildProcessWithoutNullStreams, spawn, spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { createInterface } from 'node:readline';
import { setTimeout as sleep } from 'node:timers/promises';
import type { MacWindow } from '../../core/types';
import type { Browser } from './browser';
import { layersOf, memoryOf } from './macProcess';
import { cpuSecondsOf } from './server';

type Answer = { value?: unknown; error?: string };

const middle = (values: number[]): number => values.toSorted((one, two) => one - two)[Math.floor(values.length / 2)] ?? 0;

const compile = (home: string): string => {
  if (process.platform !== 'darwin') throw new Error('A Mac window can only be measured on a Mac');
  const program = join(home, 'window');
  const { status, stderr } = spawnSync('swiftc', ['-O', join(import.meta.dirname, 'window.swift'), '-o', program], { encoding: 'utf8' });
  if (status !== 0) throw new Error(`The window could not be made. It needs Xcode's command line tools: xcode-select --install\n${stderr}`);
  return program;
};

/** Sends the window one command at a time, each once the one before is answered. */
const talkTo = (child: ChildProcessWithoutNullStreams) => {
  const answers = createInterface({ input: child.stdout })[Symbol.asyncIterator]();
  return async (command: object): Promise<unknown> => {
    child.stdin.write(`${JSON.stringify(command)}\n`);
    const { value: line, done } = await answers.next();
    if (done) throw new Error('The window closed before it answered');
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- what window.swift says.
    const { value, error } = JSON.parse(line) as Answer;
    if (error !== undefined) throw new Error(`The page failed on ${JSON.stringify(command)}: ${error}`);
    return value;
  };
};

/** A page's memory swings as WebKit draws and tidies, so the middle of a few looks is taken. */
const steadyMemory = async (pid: number, looks: number[] = []): Promise<number> => {
  if (looks.length === 5) return middle(looks);
  await sleep(500);
  return steadyMemory(pid, [...looks, memoryOf(pid)]);
};

/** A hidden window with the web view of a Mac app. */
export const openMacWindow = async ({ library }: MacWindow, home: string): Promise<Browser> => {
  const { file, call } = library?.(home) ?? {};
  const child = spawn(compile(home), file !== undefined && call !== undefined ? [file, call] : []);
  child.stderr.pipe(process.stderr);
  const tell = talkTo(child);
  const page = async () => Number(await tell({}));
  return {
    leftovers: { what: 'drawn layers left by a visit', most: 2 },
    memoryMost: 200,
    open: async (open) => {
      await tell({ open });
    },
    ask: (ask) => tell({ ask }),
    wheel: async (wheel) => {
      await tell({ wheel });
    },
    memoryMb: async () => steadyMemory(await page()),
    cpuSeconds: async () => cpuSecondsOf(await page()),
    // The window's own process keeps the layers, not the page's.
    left: async () => layersOf(child.pid ?? 0),
    stop: () => void child.kill(),
  };
};
