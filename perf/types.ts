/**
 * The most a page may cost. What it holds in memory has no limit: that says when the browser last tidied up, not what the page
 * does. What it never gives back has one.
 */
export type PageBudget = {
  /** From opening it to its `ready`, on a first visit. */
  readyMs?: number;
  /** The scripts and styles it loads. */
  loadKb?: number;
  /** The share of a processor it uses while nobody touches it; not asked of a page with a `stay`, which is busy. */
  idleCpu?: number;
  /** The elements (in Chrome) or drawn layers (in a Mac window) each visit leaves behind. */
  keptPerVisit?: number;
  /** The memory each visit leaves behind. */
  mbPerVisit?: number;
  /** The memory it gains over its `stay`. */
  mbWhileOpen?: number;
};

/** A page `tenets perf` visits. */
export type PerfPage = {
  name: string;
  path: string;
  /** A selector for something only this page has, there once its data is. */
  ready: string;
  /** A script that puts the page to work, such as a click that shows all of a long list, and the selector it is done at. */
  act?: { script: string; ready: string };
  /** What to scroll with the mouse wheel, by its selector. It has to be long enough to scroll. */
  wheel?: string;
  /** For a page that is busy while open, such as one that shows video: the seconds to stay on it, to see that its memory stops growing. */
  stay?: number;
  most?: PageBudget;
};

/**
 * A hidden window with the web view a Mac app shows its pages in (Electrobun, Tauri and others), instead of Chrome.
 * `library` is a native one of the app's own to load into it first, and the function of its to call.
 */
export type MacWindow = { library?: (home: string) => { file: string; call: string } };

/** Something else to measure, while the app runs: a file's size, a window of its own. */
export type OwnMeasure = { name: string; unit: string; most: number; take: (app: { url: string; server: number; home: string }) => number | Promise<number> };

/** What `tenets perf` runs and measures. */
export type Perf = {
  /** Builds the app as people get it: a development build says nothing of what they get. */
  build?: string[];
  start: string[];
  url: string;
  /** Settings for the app: `home` is an empty folder, thrown away after, to keep it from anyone's real data. */
  env?: (home: string) => Record<string, string>;
  /** Fills `home` with made-up data, as much as a well-used app has. */
  prepare?: (home: string) => void | Promise<void>;
  pages: PerfPage[];
  /** Measures in the web view of a Mac app. Without it, in Chrome. */
  macWindow?: MacWindow;
  /** The most the server may take: from its start to its first answer, and with nothing asked of it. */
  server?: { startMs?: number; idleCpu?: number };
  also?: OwnMeasure[];
};
