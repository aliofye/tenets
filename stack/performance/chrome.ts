import { spawn } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { until } from './until';

const PLACES = [
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
  '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
];

type Answer = Record<string, unknown>;
type Said = { id?: number; method?: string; params?: Answer; result?: Answer; error?: { message: string } };

/** A line to Chrome: `send` asks for something and waits for the answer, and `on` hears what it tells by itself. */
export type Line = {
  send: (method: string, params?: Answer) => Promise<Answer>;
  on: (method: string, hear: (params: Answer) => void) => void;
  close: () => void;
};

const connect = async (url: string): Promise<Line> => {
  const socket = new WebSocket(url);
  const waiting = new Map<number, { resolve: (answer: Answer) => void; reject: (error: Error) => void }>();
  const listeners = new Map<string, (params: Answer) => void>();
  const count = { last: 0 };
  await new Promise((resolve, reject) => {
    socket.addEventListener('open', resolve, { once: true });
    socket.addEventListener('error', () => reject(new Error('Chrome closed the line')), { once: true });
  });
  socket.addEventListener('close', () => {
    for (const { reject } of waiting.values()) reject(new Error('Chrome closed before it answered'));
  });
  socket.addEventListener('message', ({ data }) => {
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the shape of every message in Chrome's protocol.
    const { id, method, params = {}, result = {}, error } = JSON.parse(String(data)) as Said;
    if (method !== undefined) listeners.get(method)?.(params);
    const asked = id === undefined ? undefined : waiting.get(id);
    if (id === undefined || !asked) return;
    waiting.delete(id);
    if (error) asked.reject(new Error(error.message));
    else asked.resolve(result);
  });
  return {
    send: (method, params = {}) =>
      new Promise((resolve, reject) => {
        count.last += 1;
        waiting.set(count.last, { resolve, reject });
        socket.send(JSON.stringify({ id: count.last, method, params }));
      }),
    on: (method, hear) => void listeners.set(method, hear),
    close: () => socket.close(),
  };
};

/** Starts a Chrome with no window, on a profile of its own in `dir`, and answers with a line to its one page. */
export const openPage = async (dir: string): Promise<Line & { stop: () => void }> => {
  const executable = PLACES.find((path) => existsSync(path));
  if (executable === undefined) throw new Error('Install Google Chrome, or a browser made from it, to measure the app in');
  const flags = ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${dir}`, '--no-first-run', '--no-default-browser-check', '--mute-audio'];
  const child = spawn(executable, [...flags, '--window-size=1440,900', 'about:blank'], { stdio: 'ignore' });
  const stop = () => void child.kill();
  process.once('exit', stop);
  try {
    const file = join(dir, 'DevToolsActivePort');
    const port = await until('Chrome did not start', () => (existsSync(file) ? readFileSync(file, 'utf8').split('\n')[0] : undefined));
    const address = await until('Chrome opened no page', async () => {
      // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- Chrome's own list of what it has open.
      const open = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()) as { type: string; webSocketDebuggerUrl: string }[];
      return open.find(({ type }) => type === 'page')?.webSocketDebuggerUrl;
    });
    return { ...(await connect(address)), stop };
  } catch (error) {
    child.kill();
    throw error;
  }
};
