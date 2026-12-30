import { setTimeout as sleep } from 'node:timers/promises';
import type { Browser } from './browser';
import { steadyGain } from './steadyGain';
import type { PageBudget, PerfPage } from './types';
import { until } from './until';

const WARM = 2;
const VISITS = 8;
const IDLE_SECONDS = 4;
const TURNS = 6;
const OPENS = 3;
/** How many stretches a page's stay, and the visits to it, are looked at in. */
const STRETCHES = 4;

const isOn = async (browser: Browser, selector: string): Promise<boolean> =>
  (await browser.ask(`document.querySelector(${JSON.stringify(selector)}) !== null`)) === true;

const WHERE = "`${location.pathname}: ${document.body.innerText.slice(0, 300).replace(/\\s+/g, ' ')}`";

/** Waits for something to show, or fails with what the page shows instead. */
const shown = async (browser: Browser, name: string, selector: string): Promise<void> => {
  try {
    await until(`${name} never showed ${selector}`, async () => ((await isOn(browser, selector)) ? true : undefined));
  } catch (error) {
    throw new Error(`${name} never showed ${selector}. It is at ${String(await browser.ask(WHERE))}`, { cause: error });
  }
};

type Panel = { left: number; top: number; scrolled: number };

/** The middle of what a selector finds, and how far it is scrolled. */
const panelAt = async (browser: Browser, selector: string): Promise<Panel> => {
  const script = `(() => { const panel = document.querySelector(${JSON.stringify(selector)}); const { left, top, width, height } = panel.getBoundingClientRect(); return { left: left + width / 2, top: top + height / 2, scrolled: panel.scrollTop }; })()`;
  // eslint-disable-next-line typescript/no-unsafe-type-assertion -- what the script above gives.
  return (await browser.ask(script)) as Panel;
};

const turnWheel = async (browser: Browser, turn: { left: number; top: number; down: boolean }, turns = TURNS): Promise<void> => {
  if (turns === 0) return;
  await browser.wheel(turn);
  await sleep(50);
  await turnWheel(browser, turn, turns - 1);
};

/** Scrolls a panel away from the end it is at. One that didn't move would pass for a panel that leaves nothing behind. */
const scroll = async (browser: Browser, name: string, selector: string): Promise<void> => {
  const { left, top, scrolled } = await panelAt(browser, selector);
  await turnWheel(browser, { left, top, down: scrolled <= 0 });
  await until(`The wheel did not scroll ${selector} on ${name}: it needs to be longer than its place`, async () =>
    (await panelAt(browser, selector)).scrolled === scrolled ? undefined : true,
  );
};

/** Waits for the page, then puts it to work the way the project says. */
const settle = async (browser: Browser, { name, ready, act, wheel }: PerfPage): Promise<void> => {
  await shown(browser, name, ready);
  if (act) {
    await browser.ask(`${act.script}; 1`);
    await shown(browser, name, act.ready);
  }
  if (wheel !== undefined) await scroll(browser, name, wheel);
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

/** Looks at the memory now, and again after each few visits. */
const looksBetween = async (browser: Browser, visitSome: () => Promise<void>, looks: number[] = []): Promise<number[]> => {
  const seen = [...looks, await browser.memoryMb()];
  if (seen.length > STRETCHES) return seen;
  await visitSome();
  return looksBetween(browser, visitSome, seen);
};

/** What each visit leaves behind, looked at on the page it leaves for, after a few visits, which may fill caches. */
const leftPerVisit = async (browser: Browser, page: PerfPage, from: PerfPage): Promise<PageBudget> => {
  await move(browser, from);
  await visit(browser, page, from, WARM);
  const before = await browser.left();
  // A browser tidies up when it likes, so two looks alone would take what waits for that as left behind.
  const looks = await looksBetween(browser, () => visit(browser, page, from, VISITS / STRETCHES));
  const kept = (await browser.left()) - before;
  return { keptPerVisit: Math.max(0, kept / VISITS), mbPerVisit: steadyGain(looks) / VISITS };
};

const looksOver = async (browser: Browser, seconds: number, looks: number[] = []): Promise<number[]> => {
  const seen = [...looks, await browser.memoryMb()];
  if (seen.length > STRETCHES) return seen;
  await sleep((seconds * 1000) / STRETCHES);
  return looksOver(browser, seconds, seen);
};

const idleCpuOf = async (browser: Browser): Promise<number> => {
  await sleep(1000);
  const before = await browser.cpuSeconds();
  await sleep(IDLE_SECONDS * 1000);
  return (((await browser.cpuSeconds()) - before) / IDLE_SECONDS) * 100;
};

/** How long it takes from opening the page to its `ready`, by the page's own clock: the middle of a few times. */
const readyMsOf = async (browser: Browser, url: string, page: PerfPage, times: number[] = []): Promise<number> => {
  if (times.length === OPENS) return times.toSorted((one, two) => one - two)[Math.floor(OPENS / 2)] ?? 0;
  // The page before stays until the new one takes its place, and would pass for it.
  await browser.ask('window.isBefore = true; 1');
  await browser.open(new URL(page.path, url).href);
  await until(`${page.name} never opened`, async () => ((await browser.ask('window.isBefore === true')) === true ? undefined : true));
  await shown(browser, page.name, page.ready);
  const time = Number(await browser.ask('performance.now()'));
  return readyMsOf(browser, url, page, [...times, time]);
};

/** The scripts and styles the page has loaded. */
const LOADED = `[...new Set(performance.getEntriesByType('resource').map(({ name }) => name).filter((name) => /\\.(js|mjs|css)(\\?|$)/.test(name)))]`;

/** Their size unpacked, in KB: weighed here, as a browser says nothing of the ones it had already. */
const loadedKb = async (browser: Browser): Promise<number> => {
  // eslint-disable-next-line typescript/no-unsafe-type-assertion -- what the script above gives.
  const files = (await browser.ask(LOADED)) as string[];
  const sizes = await Promise.all(files.map(async (file) => (await (await fetch(file)).arrayBuffer()).byteLength));
  return sizes.reduce((total, size) => total + size, 0) / 1024;
};

/** Opens the page as a first visit does, then measures it, going back and forth to `other`, if any, for what it leaves behind. */
export const measurePage = async (browser: Browser, url: string, page: PerfPage, other: PerfPage | undefined): Promise<PageBudget> => {
  const readyMs = await readyMsOf(browser, url, page);
  await settle(browser, page);
  await sleep(1000);
  const loadKb = await loadedKb(browser);
  // A page that is busy while open is never at rest, so what counts there is that its memory stops growing.
  const open = page.stay === undefined ? { idleCpu: await idleCpuOf(browser) } : { mbWhileOpen: steadyGain(await looksOver(browser, page.stay)) };
  return { readyMs, loadKb, ...open, ...(other && (await leftPerVisit(browser, page, other))) };
};
