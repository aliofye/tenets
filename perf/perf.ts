import { spawn, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, openSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { isOver, lineOf, type Measure, pageMeasures } from './budgets';
import { openChrome } from './chromeBrowser';
import { openMacWindow } from './macWindow';
import { measurePage } from './page';
import { idleCpuOf } from './server';
import type { Perf } from './types';
import { until } from './until';

const answers = async (url: string): Promise<true | undefined> => {
  // Dropped: an app still starting refuses the connection, and is asked again until its time is up.
  const answer = await fetch(url).catch(() => undefined);
  return answer?.ok ? true : undefined;
};

const serverMeasures = async (pid: number, startMs: number, { server = {} }: Perf): Promise<Measure[]> => [
  { name: 'Server: first answer in', value: startMs, unit: 'ms', most: server.startMs ?? 2000 },
  { name: 'Server: CPU, with nothing to do', value: await idleCpuOf(pid), unit: '%', most: server.idleCpu ?? 3 },
];

/** Each page in turn, since two at once would take the computer from each other. */
const pagesMeasured = async ({ pages, url, macWindow }: Perf, home: string): Promise<Measure[]> => {
  const browser = await (macWindow ? openMacWindow(macWindow, home) : openChrome(join(home, 'chrome')));
  try {
    // Each is visited from the first, so what is left behind is the page's own, unless the first leaks: then every one shows it.
    const [first] = pages;
    return await pages.reduce<Promise<Measure[]>>(async (before, page) => {
      const done = await before;
      return [...done, ...pageMeasures(page, await measurePage(browser, url, page, page === first ? undefined : first), browser)];
    }, Promise.resolve([]));
  } finally {
    browser.stop();
  }
};

const ownMeasures = ({ also = [], url }: Perf, server: number, home: string): Promise<Measure[]> =>
  also.reduce<Promise<Measure[]>>(async (before, { name, unit, most, take }) => {
    const done = await before;
    return [...done, { name, unit, most, value: await take({ url, server, home }) }];
  }, Promise.resolve([]));

const measured = async (perf: Perf, root: string, home: string): Promise<Measure[]> => {
  const [command = '', ...args] = perf.start;
  if (await answers(perf.url)) throw new Error(`Something answers at ${perf.url} already: give the app measured a port of its own`);
  // What the app prints is only worth reading when it doesn't start.
  const log = join(home, 'app.log');
  const printed = openSync(log, 'a');
  const started = performance.now();
  const server = spawn(command, args, { cwd: root, env: { ...process.env, ...perf.env?.(home) }, stdio: ['ignore', printed, printed], detached: true });
  const { pid } = server;
  if (pid === undefined) throw new Error(`${perf.start.join(' ')} did not start`);
  // The whole group, with whatever the app started. One that stopped by itself has none left.
  const stop = () => {
    if (server.exitCode === null) process.kill(-pid);
  };
  process.once('exit', stop);
  try {
    await until(`The app did not answer at ${perf.url}`, () => {
      if (server.exitCode !== null) throw new Error(`${perf.start.join(' ')} stopped with code ${server.exitCode}:\n${readFileSync(log, 'utf8').slice(-2000)}`);
      return answers(perf.url);
    });
    const ofServer = await serverMeasures(pid, performance.now() - started, perf);
    return [...ofServer, ...(await pagesMeasured(perf, home)), ...(await ownMeasures(perf, pid, home))];
  } finally {
    process.off('exit', stop);
    stop();
  }
};

/** Builds the app, runs it on made-up data, and answers whether everything measured is within its budget. */
export const perf = async (config: Perf | undefined, root: string): Promise<boolean> => {
  if (!config) throw new Error('tenets.config.ts has no `perf` yet: `tenets setup performance` says how to write it');
  const [command, ...args] = config.build ?? [];
  if (command !== undefined && spawnSync(command, args, { cwd: root, stdio: ['ignore', 'ignore', 'inherit'] }).status !== 0)
    throw new Error('The build failed');
  const home = mkdtempSync(join(tmpdir(), 'tenets-perf-'));
  // Stopped halfway, it still ends as usual, so nothing it started runs on.
  for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => process.exit(1));
  try {
    mkdirSync(join(home, 'chrome'));
    await config.prepare?.(home);
    const measures = await measured(config, root, home);
    for (const measure of measures) console.log(lineOf(measure));
    const over = measures.filter(isOver).length;
    console.log(over ? `\n${over} of ${measures.length} are over budget: find what grew before raising one` : `\nAll ${measures.length} are within budget`);
    return over === 0;
  } finally {
    // Chrome may still be writing its last files as it closes.
    rmSync(home, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
  }
};
