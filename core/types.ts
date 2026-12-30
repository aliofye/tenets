/** One thing that is checked. `finds` lists what breaks it, and `command` is a program that fails when something does. A slow one runs on a push, not on every commit. */
export type Guard = { name: string; keeps: string; slow?: boolean } & ({ finds: () => string[] } | { command: string[] });

/**
 * An import in a module: a relative one as the path it reaches from the project's root, a package by its name. `values`
 * names what it takes as values, not types (`default`, `*` for a namespace, a side effect or a dynamic import).
 */
export type Import = { target: string; typeOnly: boolean; values: string[] };

/** Files matching `from` never import a target matching `never`, but for the imports `unless` lets through; `why` says what to do instead. */
export type LayerRule = { from: RegExp; never: RegExp; unless?: (imported: Import, file: string) => boolean; why: string };

/**
 * Somewhere in the project, as a path from its top: a folder stands for all that is in it, and a module may leave out its
 * ending. `*` stands for one name or part of one, and `**` for any folders between. A package is a place too, by its name.
 */
export type Place = string;

/**
 * One way in to something the rest of the project should not depend on: an outside system, a vendor's package, or a
 * piece of work that must happen in one place. Only what is behind the door knows it, so only that changes when it does.
 */
export type Door = {
  /** What is behind it. A folder's own files always may. */
  to?: Place;
  /** Only these values of it, when the rest is free to use. */
  taking?: string[];
  /** The words that give it away. Code elsewhere never says them, comments aside. */
  words?: RegExp;
  /** The words that give it away in a prompt, besides those. */
  promptWords?: RegExp;
  /** Who may go through. */
  from: Place[];
  /** Where the words may also be, though nothing there goes through. */
  spokenIn?: Place[];
  /** Why it is closed, and what to do instead. */
  why: string;
};

/** Two sides that must be able to change without each other: nothing in `folder` imports anything `from` there. */
export type Apart = { folder: Place; from: Place[]; why: string };

/** One file let past the import rules for one thing it imports, with the reason. It is reported once it isn't needed. */
export type Exception = { file: string; imports: Place; why: string };

/**
 * A rule of the project's own. It runs with the other checks, and `tenets guide` tells people and agents of it. One that
 * several projects need belongs in Tenets.
 */
export type Rule = {
  /** What holds when it is kept, as a sentence. */
  name: string;
  /** What goes wrong without it, and what to do instead. */
  why: string;
  /** Where it holds: everywhere when not said, but for tests. */
  covers?: Place[];
  /** Where it doesn't, each with the reason. */
  except?: Record<Place, string>;
  /** What breaks it: a pattern to look for in each line, comments aside, or a function that answers with the lines that do. */
  finds: RegExp | ((source: string, file: string) => number[]);
  /** The files that broke it when it came in, and how often. A count may only go down. */
  still?: Record<string, number>;
};

/** Words for something the project no longer has, and what to say now. */
export type Retired = { words: RegExp; now: string; spokenIn?: Place[] };

/** What a project's own files need beyond the usual names. */
export type NameRules = {
  /** Files a tool named in kebab-case, as shadcn does. */
  kebabCase?: RegExp;
  /** Files whose names a framework decides, such as a router's pages. */
  free?: RegExp;
  /** Files that are not code but are named like it, in camelCase. */
  alsoNamed?: RegExp;
};

/** The most a page may cost. What isn't said has Tenets' own limit. */
export type PageBudget = {
  /** Scripts and styles it loads, unpacked. */
  loadKb?: number;
  /** What it holds: its scripts alone in Chrome, and all of its process in a Mac window, after going back and forth to it. */
  memoryMb?: number;
  /** How busy it is with nobody touching it, in percent of one core. */
  idleCpu?: number;
  /** What a visit leaves behind once the page is left: elements in Chrome, drawn layers in a Mac window. */
  keptPerVisit?: number;
};

/** A page `tenets perf` visits. */
export type PerfPage = {
  name: string;
  path: string;
  /** A selector for something only this page has, there once its data is. */
  ready: string;
  /** A script that puts the page to work, such as a click that shows all of a long list, and the selector it is done at. */
  act?: { script: string; ready: string };
  /** What to turn the mouse wheel over, by its selector. */
  wheel?: string;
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
  server?: { memoryMb?: number; idleCpu?: number };
  also?: OwnMeasure[];
};

/** What a project decides for itself, in its tenets.config.ts. */
export type Config = {
  /** What it is built with: names of folders in stack/, or a part of its own making. Those they need come along. */
  stack: (string | Base)[];
  /** The folders that hold its own code, or none to check all of it. */
  source?: string[];
  /** Files a tool wrote, which keep the look it gave them. */
  generated?: RegExp;
  /** Which folders may import which, besides its stack's own rules. */
  layers?: LayerRule[];
  /** What has one way in, besides the doors of its stack. */
  doors?: Door[];
  /** What must be able to change without each other. */
  apart?: Apart[];
  /** Modules that work something out from what they are given, and so never read, write, or ask the time. */
  pure?: Place[];
  /** The folders of prompts and other long texts. Text of `limit` characters or more (160) beside them belongs there. */
  prompts?: { folders: Place[]; limit?: number };
  retired?: Retired[];
  /** The files that may break an import rule, and why. */
  exceptions?: Exception[];
  /** A folder of code that every one of `sides` uses: a module only one side uses belongs to that side. */
  shared?: { shared: string; sides: string[] };
  names?: NameRules;
  /** For a rule it is still taking on: the files that break it, and how often. A count may only go down. */
  still?: Record<string, Record<string, number>>;
  /** What the app may cost, for `tenets perf`. */
  perf?: Perf;
  /** Its own rules about its code. */
  rules?: Rule[];
  /** Its own checks of any other kind, such as a command to run. */
  guards?: Guard[];
};

/** A project as the guards see it. */
export type Project = { config: Config; stack: Base[] };

/**
 * What a project gets from one part of its stack, such as React. Its folder holds this, and any of: `guide.md`, how to
 * write code with it; `setup.md`, which tool makes it and what to change after; and `files/`, Tenets' own files that every
 * project gets when it lacks them, which end in `.txt`, so no tool takes them for this repo's own.
 */
export type Base = {
  name: string;
  about: string;
  folder: string;
  /** The parts it builds on. */
  needs?: string[];
  guards?: (project: Project) => Guard[];
  layers?: LayerRule[];
  doors?: Door[];
  apart?: Apart[];
  /** For a tool that another could replace: what it does here, such as lint. The stack's samples hold any that takes over to it. */
  job?: string;
  /** The packages of Tenets' own that it runs, which `bun run fresh` keeps current together. */
  tools?: string[];
  /** Scripts for the project's package.json, when it lacks them. */
  scripts?: Record<string, string>;
  /** The command that lays out every file. */
  format?: string[];
  /** Packages every project needs for the checks. */
  devPackages?: string[];
  /** Other names for its files, by the name in `files/`: a project that has one keeps it, and gets no second. */
  alsoCalled?: Record<string, string[]>;
  /**
   * For a tool that writes files into the project: the folders it writes, none when the project doesn't use it. Those
   * files keep the names and look it gave them, and `tenets add` finds the tool by them.
   */
  toolFolders?: (root: string) => string[];
  /** The packages that show a project uses it, for `tenets add` to find it by. */
  packages?: string[];
  /** The files that show it, for a tool that is no package of the project's. */
  files?: string[];
  /** Writes or links its settings files, and answers with the ones it changed. */
  configure?: (root: string, stack: Base[]) => string[];
};
