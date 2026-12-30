/** One thing that is checked. `finds` lists what breaks it, and `command` is a program that fails when something does. A slow one runs on a push, not on every commit. */
export type Guard = { name: string; keeps: string; slow?: boolean } & ({ finds: () => string[] } | { command: string[] });

/**
 * An import in a module: a relative one as the path it reaches from the project's root, a package by its name. `values`
 * names what it takes as values, not types (`default`, `*` for a namespace, a side effect or a dynamic import).
 */
export type Import = { target: string; typeOnly: boolean; values: string[] };

/** Files matching `from` never import a target matching `never`, but for the imports `unless` lets through; `why` says what to do instead. */
export type LayerRule = { from: RegExp; never: RegExp; unless?: (imported: Import, file: string) => boolean; why: string };

/** What a project's own files need beyond the usual names. */
export type NameRules = {
  /** Files a tool named in kebab-case, as shadcn does. */
  kebabCase?: RegExp;
  /** Files whose names a framework decides, such as a router's pages. */
  free?: RegExp;
  /** Files that are not code but are named like it, in camelCase. */
  alsoNamed?: RegExp;
};

/** What a project decides for itself, in its seed.config.ts. */
export type Config = {
  /** What it is built with: names of folders in stack/, or a part of its own making. Those they need come along. */
  stack: (string | Part)[];
  /** The folders that hold its own code, or none to check all of it. */
  source?: string[];
  /** Files a tool wrote, which keep the look it gave them. */
  generated?: RegExp;
  /** Which folders may import which, besides its stack's own rules. */
  layers?: LayerRule[];
  /** A folder of code that every one of `sides` uses: a module only one side uses belongs to that side. */
  shared?: { shared: string; sides: string[] };
  names?: NameRules;
  /** For a rule it is still taking on: the files that break it, and how often. A count may only go down. */
  still?: Record<string, Record<string, number>>;
  /** Checks only this project has. */
  guards?: Guard[];
};

/** A project as the guards see it. */
export type Project = { config: Config; stack: Part[] };

/** The packages and scripts of a starter app. */
export type App = {
  scripts?: Record<string, string>;
  /** The file package.json names as the app's start, for a tool that looks there. */
  main?: string;
  packages?: string[];
  devPackages?: string[];
  /** Commands to run once the packages are in, for a tool that picks versions itself. */
  afterInstall?: string[][];
};

/**
 * What a project gets from one part of its stack, such as React. Its folder holds this, and any of: `guide.md`, how to write code with it;
 * `files/`, files every project gets when it lacks them; and `starter/`, a small app for a new project. Those end in
 * `.txt`, so no tool takes them for this repo's own.
 */
export type Part = {
  name: string;
  about: string;
  folder: string;
  /** The parts it builds on. */
  needs?: string[];
  guards?: (project: Project) => Guard[];
  layers?: LayerRule[];
  /** The command that lays out every file. */
  format?: string[];
  /** What its small app needs, for a project that starts with it. One that exists has its own. */
  app?: App;
  /** Packages every project needs for the checks. */
  devPackages?: string[];
  /** Other names for its files, by the name in `files/`: a project that has one keeps it, and gets no second. */
  alsoCalled?: Record<string, string[]>;
  /** The files another tool writes into the project, in its own kebab-case names and look, if the project uses it. */
  toolFiles?: () => RegExp | null;
  /** Writes or links its settings files, and answers with the ones it changed. */
  configure?: (root: string, stack: Part[]) => string[];
  /** For TypeScript: a config to build on, and the global types its code sees. */
  tsconfig?: { extends?: string; types?: string[] };
};
