import { setTimeout as sleep } from 'node:timers/promises';
import type { Browser } from './browser';
import { type Line, openPage } from './chrome';

/** How often elements are counted. Chrome lets go of a page after about five tries, so this leaves room. */
const COUNTS = 12;

const metric = async (line: Line, wanted: string): Promise<number> => {
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the answer's shape in Chrome's protocol.
  const { metrics } = (await line.send('Performance.getMetrics')) as { metrics: { name: string; value: number }[] };
  return metrics.find(({ name }) => name === wanted)?.value ?? 0;
};

/** What is still held once Chrome lets go of all it can: garbage goes in the end and a leak never does, so the lowest count is the true one. */
const held = async (line: Line, wanted: string, times: number): Promise<number> => {
  await line.send('HeapProfiler.collectGarbage');
  await sleep(150);
  const now = await metric(line, wanted);
  return times <= 1 ? now : Math.min(now, await held(line, wanted, times - 1));
};

const ask = async (line: Line, expression: string): Promise<unknown> => {
  const { result, exceptionDetails } = await line.send('Runtime.evaluate', { expression, returnByValue: true });
  if (exceptionDetails !== undefined) throw new Error(`The page failed on ${expression}`);
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- what the protocol calls a remote object.
  return (result as { value?: unknown }).value;
};

/** Chrome without a window, with its files in `dir`. */
export const openChrome = async (dir: string): Promise<Browser> => {
  const line = await openPage(dir);
  await line.send('Performance.enable');
  return {
    leftovers: { what: 'elements left by a visit', most: 5 },
    memoryLeftMost: 0.5,
    open: async (url) => {
      await line.send('Page.navigate', { url });
    },
    ask: (script) => ask(line, script),
    wheel: async ({ left, top, down }) => {
      await line.send('Input.dispatchMouseEvent', { type: 'mouseWheel', x: left, y: top, deltaX: 0, deltaY: down ? 120 : -120 });
    },
    memoryMb: async () => (await held(line, 'JSHeapUsedSize', 3)) / 1e6,
    cpuSeconds: () => metric(line, 'TaskDuration'),
    left: () => held(line, 'Nodes', COUNTS),
    stop: () => {
      line.close();
      line.stop();
    },
  };
};
