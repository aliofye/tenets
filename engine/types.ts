import type { Perf } from '../perf/types';

/**
 * Somewhere in a project, as a path from its top. A folder stands for all that is in it, and a module may leave out its
 * ending. `*` stands for one name or part of one, `**` for any folders between, and `{routes}` for wherever this project
 * keeps its routes. A package is a place too, by its name.
 */
export type Place = string;

/** The text of files, by their path. */
export type Files = Record<string, string>;

/** Something that breaks a tenet. */
export type Finding = {
  file?: string;
  line?: number;
  /** What is there, such as `imports server/store/db`. */
  says: string;
  /** The rule of the tool's that found it, when a tenet names that rule. */
  rule?: string;
};

/** What a check sees of a project. It never reads the disk itself, so an example can stand in for a project. */
export type Repo = {
  root: string;
  /** Every file, committed or not, but for those git ignores. */
  files: string[];
  /** The project's own modules: no tests, and nothing a tool wrote. */
  modules: string[];
  /** A file's text, or null when there is none. */
  read: (file: string) => string | null;
  /** The places a role stands for here, with every `{role}` in them filled in. */
  where: (places: Place[]) => Place[];
  /** Whether a tool or a framework wrote the file, so it keeps the name and look it was given. */
  isGenerated: (file: string) => boolean;
  /** What the tool for a job finds. It runs once, however many tenets ask. */
  ask: (job: Job) => Promise<Finding[]>;
};

/** Lint rules a tenet is checked by, by the names Oxlint gives them, which are mostly ESLint's. */
export type LintRules = {
  rules: Record<string, unknown>;
  /** Where they hold: everywhere when not said. */
  within?: Place[];
  /** Whether tests may break them. */
  notInTests?: boolean;
};

/** One way to see whether a tenet holds. */
export type Check = {
  finds: (repo: Repo) => Finding[] | Promise<Finding[]>;
  /** Waits for a push, instead of holding up every commit. */
  slow?: boolean;
  /** Looks at a commit's message, in the file `COMMIT_MSG`, as the commit is made. */
  onCommit?: boolean;
  /** For the linter, which needs every tenet's rules before it runs. */
  lint?: LintRules;
};

/**
 * One thing you hold to be true of good code. The guide people and agents read, the check, what it says when it fails, and
 * the example that proves the check all come from here.
 */
export type Tenet = {
  /** Its pack and its name, such as `hono/routes-only-translate`. */
  id: string;
  /** What holds when it is kept, as a sentence without its full stop. */
  says: string;
  /** What goes wrong without it. */
  why: string;
  /** How to keep it, and so what to do when it is broken. */
  how?: string;
  /** How to notice you broke it, for what no check can see. */
  sign?: string;
  /** How it is checked. Without one it is only taught. */
  check?: Check | Check[];
  /** Files with something wrong in each line that ends in `✗`, and nothing wrong in the rest. */
  example?: Files;
  /** Still new: it is shown, and fails nothing until the next major version. */
  advice?: boolean;
};

/** Work a tool does for the project, which another tool could take over. */
export type Job = 'lint' | 'format' | 'unused' | 'test' | 'types';

/** A tool that does one job. */
export type Tool = {
  name: string;
  job: Job;
  finds: (project: Project) => Promise<Finding[]>;
  /** The command that puts right what it finds, for `tenets format`. */
  fix?: string[];
  /** The packages of Tenets' own that it runs, which `bun run fresh` keeps current together. */
  runs?: string[];
  /** Packages the project needs for it. */
  packages?: string[];
  scripts?: Record<string, string>;
  /** The names its settings file goes by, so a project that has one gets no second. */
  settings?: string[];
  /** Writes or links its settings, and answers with the files it changed. */
  configure?: (project: Project) => string[];
};

/** Tenets that belong together, with what a project needs to follow them. */
export type Pack = {
  name: string;
  about: string;
  /**
   * Its folder, which may hold `guide.md`, for what is no tenet, such as where things go; `setup.md`, which tool makes it and
   * what to change after; `skills/`, for agents; and `files/`, for every project that lacks them.
   */
  folder?: string;
  /** The packs it builds on. */
  needs?: Pack[];
  tenets?: Tenet[];
  /** Where it expects things, by role. A project says where it keeps them itself. */
  places?: Places;
  /** The packages and files that show a project uses it. */
  detects?: { packages?: string[]; files?: string[] };
  /** The folders its tool writes into, which keep the names and look it gave them. */
  generated?: (read: Repo['read']) => Place[];
  tools?: Tool[];
};

/** Where things are, by role. `false` says the project has none. */
export type Places = Record<string, Place | Place[] | false>;

/** What a project decides for itself, in its tenets.config.ts. */
export type Config = {
  packs: Pack[];
  /** Tenets of its own. */
  tenets?: Tenet[];
  /** Where it keeps things, when that isn't where a pack expects them. */
  places?: Places;
  /**
   * What it doesn't hold to, by tenet, with the reason: a sentence turns the tenet off, and a list of places lets only those
   * past. You hear when a place no longer needs it.
   */
  except?: Record<string, string | Record<Place, string>>;
  /** Tenets that are shown and fail nothing, while the project gets there. */
  advice?: string[];
  /** The folders of its own code, or none for all of it. */
  source?: Place[];
  /** Files a tool or framework wrote or named, besides what its packs know of. */
  generated?: Place[];
  /** Its own tool for a job, or `false` for none. */
  tools?: Partial<Record<Job, Tool | false>>;
  /** What the app may cost, for `tenets perf`. */
  perf?: Perf;
};

/** A project with everything its config leaves out worked out. */
export type Project = {
  repo: Repo;
  config: Config;
  packs: Pack[];
  /** What it holds to. */
  tenets: Tenet[];
  /** What it turned off, with its reason. */
  off: { tenet: Tenet; reason: string }[];
  tools: Tool[];
  /** A text with each `{role}` as this project has it. */
  fill: (text: string) => string;
};
