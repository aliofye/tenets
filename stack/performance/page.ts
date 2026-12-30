import { setTimeout as sleep } from 'node:timers/promises';
import type { PageBudget, PerfPage } from '../../core/types';
import type { Browser } from './browser';
import { until } from './until';

const WARM = 2;
const VISITS = 8;
const IDLE_SECONDS = 4;
const TURNS = 6;

const isOn = async (browser: Browser, selector: string): Promise<boolean> =>
  (await browser.ask(`document.querySelector(${JSON.stringify(selector)}) !== null`)) === true;

const shown = (browser: Browser, name: string, selector: string): Promise<true> =>
  until(`${name} never showed ${selector}`, async () => ((await isOn(browser, selector)) ? true : undefined));

const turnWheel = async (browser: Browser, selector: string, turns = TURNS): Promise<void> => {
  if (turns === 0) return;
  const where = `(() => { const { left, top, width, height } = document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect(); return { left: left + width / 2, top: top + height / 2 }; })()`;
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- what the script above gives.
  await browser.wheel((await browser.ask(where)) as { left: number; top: number });
  await sleep(50);
  await turnWheel(browser, selector, turns - 1);
};

/** Waits for the page, then puts it to work the way the project says. */
const settle = async (browser: Browser, { name, ready, act, wheel }: PerfPage): Promise<void> => {
  await shown(browser, name, ready);
  if (act) {
    await browser.ask(`${act.script}; 1`);
    await shown(browser, name, act.ready);
  }
  if (wheel !== undefined) await turnWheel(browser, wheel);
};

/** Moves inside the app, as a link does, with no new load: a load would clear away whatever a page left behind. */
const move = async (browser: Browser, page: PerfPage): Promise<void> => {
  // Were it there before the page is, nothing would tell when the page has come.
  await until(`${page.ready} is on other pages than ${page.name} too: choose a \`ready\` only it has`, async () =>
    (await isOn(browser, page.ready)) ? undefined : true,
  );
  await browser.ask(`history.pushState({}, '', ${JSON.stringify(page.path)}); dispatchEvent(new PopStateEvent('popstate')); 1`);
  await settle(browser, page);
};

const visit = async (browser: Browser, page: PerfPage, from: PerfPage, times: number): Promise<void> => {
  if (times === 0) return;
  await move(browser, page);
  await move(browser, from);
  await visit(browser, page, from, times - 1);
};

/** What a visit leaves behind: counted after a few visits, which may fill caches, and again after more. It ends on the page. */
const keptPerVisit = async (browser: Browser, page: PerfPage, from: PerfPage): Promise<number> => {
  await move(browser, from);
  await visit(browser, page, from, WARM);
  const before = await browser.left();
  await visit(browser, page, from, VISITS);
  const after = await browser.left();
  await move(browser, page);
  return Math.max(0, (after - before) / VISITS);
};

/** The scripts and styles the page has loaded. */
const LOADED = `[...new Set(performance.getEntriesByType('resource').map(({ name }) => name).filter((name) => /\\.(js|mjs|css)(\\?|$)/.test(name)))]`;

/** Their size unpacked, in KB: weighed here, as a browser says nothing of the ones it had already. */
const loadedKb = async (browser: Browser): Promise<number> => {
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- what the script above gives.
  const files = (await browser.ask(LOADED)) as string[];
  const sizes = await Promise.all(files.map(async (file) => (await (await fetch(file)).arrayBuffer()).byteLength));
  return sizes.reduce((total, size) => total + size, 0) / 1024;
};

/** Opens the page as a first visit does, then measures it, going back and forth to `other`, if any, for what it leaves behind. */
export const measurePage = async (browser: Browser, url: string, page: PerfPage, other: PerfPage | undefined): Promise<PageBudget> => {
  await browser.open(new URL(page.path, url).href);
  await settle(browser, page);
  await sleep(1000);
  const loadKb = await loadedKb(browser);
  const kept = other && { keptPerVisit: await keptPerVisit(browser, page, other) };
  await sleep(1000);
  const before = await browser.cpuSeconds();
  await sleep(IDLE_SECONDS * 1000);
  const idleCpu = (((await browser.cpuSeconds()) - before) / IDLE_SECONDS) * 100;
  return { loadKb, memoryMb: await browser.memoryMb(), idleCpu, ...kept };
};
