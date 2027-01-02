/**
 * Files in a project, as a glob from its top. A folder stands for all that is in it, and a module may leave out its
 * extension. `*` stands for one name or part of one, `**` for any folders between, and `{routes}` for the folder this project
 * keeps its routes in. A package matches by its name.
 */
export type FilePattern = string;
/** The text of files, by their path. */
export type Files = Record<string, string>;
/** Something that breaks a tenet. */
export interface Finding {
    file?: string;
    line?: number;
    /** What is there, such as `imports server/store/db`. */
    says: string;
    /** The rule of the tool's that found it, when a tenet names that rule. */
    rule?: string;
    /** It is about the whole file, or the whole project, and the line only shows where it begins. */
    isWide?: boolean;
    /** How long it took, for a limit to compare. */
    seconds?: number;
}
/** Lines of a file, from 1, the last one too. */
export interface Span {
    file: string;
    from: number;
    to: number;
}
/** What a check sees of a project. It never reads the disk itself, so an example can stand in for a project. */
export interface Repo {
    root: string;
    /** Every file, committed or not, but for those git ignores. */
    files: string[];
    /** The project's own modules: no tests, and nothing a tool wrote. */
    modules: string[];
    /** A file's text, or null when there is none. */
    read: (file: string) => string | null;
    /** Where this project keeps things, by name. */
    folders: Folders;
    /** Patterns with each `{folder}` in them filled in, as this project names its folders. */
    where: (files: Where) => FilePattern[];
    /** Whether a tool or a framework wrote the file, so no tenet looks at it. */
    isIgnored: (file: string) => boolean;
    /** What the tool for a job finds. It runs once, however many tenets ask. */
    ask: (job: Job) => Promise<Finding[]>;
}
/** Files by their patterns, or by what finds them in a project, such as all that a server runs. */
export type Where = FilePattern[] | ((repo: Repo) => string[]);
/** Lint rules a tenet is checked by, by the names the linter gives them, which are mostly ESLint's. */
export interface LintRules {
    rules: Record<string, unknown>;
    /** The files they hold for: all of them when not said. */
    files?: Where;
    /** Those among them that may break them. */
    ignores?: FilePattern[];
    /** Whether tests may break them. */
    ignoreTests?: boolean;
    /** The year of JavaScript they ask for, such as 2022. They are off where a tsconfig.json has an older one. */
    lib?: number;
}
/** Whether what is found stops a commit, or is for a reviewer to judge. */
type Severity = 'warn' | 'error';
/** One way to see whether a tenet holds. */
export interface Check {
    finds: (repo: Repo) => Finding[] | Promise<Finding[]>;
    /** Where it looks, when not everywhere. With a folder's name in it, and no file there, the tenet is not checked rather than kept. */
    files?: Where;
    /** Runs only once what is quick holds, and waits for a push instead of holding up every commit. */
    slow?: boolean;
    /** The job whose tool it asks. A slow one runs for a commit too, when that tool can look at only what a change affects. */
    job?: Job;
    /** Looks at a commit's message, in the file `COMMIT_MSG`, as the commit is made. */
    onCommit?: boolean;
    /** Runs for a review, on the change that is reviewed, and never for a commit or a push. */
    onReview?: boolean;
    /** `warn` when what it finds may well be fine, so that it stops nobody: a reviewer is told where to look. When not said, as the tenet's. */
    severity?: Severity;
    /** For the tool for tests, which names `SLOW_TEST_RUN` when all of them together take longer. */
    maxSeconds?: number;
    /** For the linter, which needs every tenet's rules before it runs. */
    lint?: LintRules;
}
/** What in a change puts a tenet in question, so that a reviewer hears of it then and not every time. */
export interface Review {
    /** The files it is about: the project's own modules when not said. */
    files?: Where;
    /** What a line that was added or taken out says. Any line will do when not said. */
    changes?: RegExp;
}
/** Who says so, and where to read it. */
export interface Source {
    name: string;
    url: string;
}
/**
 * One thing you hold to be true of good code. The guide people and agents read, the check, what it says when it fails, and
 * the example that proves the check all come from here.
 */
export interface Tenet {
    /** Its pack and its name, such as `hono/routes-only-translate`. */
    id: string;
    /** What holds when it is kept, as a sentence without its full stop. */
    says: string;
    /** What goes wrong without it. */
    why: string;
    /** The recognised authority it comes from: a tool's own docs, a standard, or the author who named the idea. */
    source?: Source | Source[];
    /** No authority says so: it is a taste, or what one team learned. It is shown as such. */
    opinionated?: boolean;
    /** How to keep it, and so what to do when it is broken. */
    how?: string;
    /** How to notice you broke it, for what no check can see. */
    sign?: string;
    /** How it is checked. Without one a reviewer reads for it. */
    check?: Check | Check[];
    /**
     * When a change needs someone to read it for this tenet. One without a check is always read for, and this narrows when. One
     * with a check has it only when the check sees a part of what the tenet asks.
     */
    review?: Review;
    /** Files with something wrong in each line that ends in `✗`, and nothing wrong in the rest. */
    example?: Files;
    /** The pack it waits for: it holds only in a project that has that one too, such as `structure` for a tenet about folders. */
    withPack?: string;
    /** `warn` when its checks cannot be sure, so they stop nobody: see `Check`. A project can say otherwise under `rules`. */
    severity?: Severity;
}
/** The rule a tool for tests names for one that takes over a second. */
export declare const SLOW_TEST = "slow-test";
/** The rule it names when all of them together take longer than a check's `maxSeconds`. */
export declare const SLOW_TEST_RUN = "slow-test-run";
/** The rule a tool names for what is only wrong by settings stricter than the project's own. */
export declare const STRICTER = "stricter";
/** Work a tool does for the project, which another tool could take over. */
export type Job = 'lint' | 'format' | 'unused' | 'test' | 'types' | 'mutation';
/** A rule a tool has on. */
export interface RuleOn {
    name: string;
    /** The tenet that names it, or the project's own settings file. One that is only on with a preset has none. */
    from?: string;
}
/** Tests that pass: the files, how long all of them take in seconds, and the command that runs them and stops at the first that fails. */
export interface AffectedTests {
    files: string[];
    seconds: number;
    command: string;
}
/** What shows that a project uses something: packages in its package.json, and files. */
interface Detects {
    packages?: string[];
    files?: string[];
}
/** A tool that does one job. */
export interface Tool {
    name: string;
    job: Job;
    /** What shows that a project uses it. It then does the job there, and the one for every project does not. */
    detects?: Detects;
    finds: (project: Project) => Promise<Finding[]>;
    /** It can look at only what a change affects, and does so when the project's `onlyAffected` says so. */
    incremental?: boolean;
    /** For tests: those that import what changed since a commit, for a tool that runs them over and over. */
    affectedSince?: (root: string, base: string, stop: AbortSignal) => Promise<AffectedTests>;
    /** The rules it has on, for `tenets rules`. */
    rules?: (project: Project) => Promise<RuleOn[]>;
    /** The command that puts right what it finds, for `tenets format`: everywhere, or only in these files. */
    fix?: (project: Project, files?: string[]) => string[];
    /** The packages of Tenets' own that it runs, which `bun run fresh` keeps current together. */
    runs?: string[];
    /** Packages and scripts a new project gets for it. */
    packages?: string[];
    scripts?: Record<string, string>;
    /** Writes the settings it runs by, built on the project's own, where Tenets keeps what it makes. It changes no file of the project. */
    configure?: (project: Project) => void;
    /** Gives a new project settings to begin with, which are the project's from then on. */
    begin?: (root: string) => void;
}
/** Tenets that belong together, with what a project needs to follow them. */
export interface Pack {
    name: string;
    about: string;
    /**
     * Its directory, which may hold `guide.md`, for what is no tenet, such as where things go; `setup.md`, which tool makes it and
     * what to change after; `skills/`, for agents; and `files/`, for a new project to begin with.
     */
    directory?: string;
    /** The packs it builds on. */
    needs?: Pack[];
    tenets?: Tenet[];
    /** All its tenets are opinions, so a project has to ask for it. */
    opinionated?: boolean;
    /** The folders it expects, by name. A project says where it keeps its own. */
    folders?: Folders;
    /** The packages and files that show a project uses it. */
    detects?: Detects;
    /** The folders its tool writes into, which no tenet looks at. */
    ignores?: (read: Repo['read']) => FilePattern[];
    tools?: Tool[];
}
/** Folders by the name tenets call them. `false` says the project has none. */
export type Folders = Record<string, FilePattern | FilePattern[] | false>;
/** The files a tenet ignores, each with the reason. You hear when one no longer needs it. */
type Ignores = Record<FilePattern, string>;
/** What a project says of one tenet. Turning it down takes a reason. */
export type Rule = {
    severity: 'off' | 'warn';
    reason: string;
    ignores?: Ignores;
} | {
    severity?: 'error';
    ignores?: Ignores;
};
/** What a project decides for itself, in its tenets.config.ts. */
export interface Config {
    packs: Pack[];
    /** Tenets of its own. */
    tenets?: Tenet[];
    /** Where its folders are, when that isn't where a pack expects them. */
    folders?: Folders;
    /** How hard it holds to a tenet, by the tenet's id: `off`, `warn` or `error`, and the files it ignores. */
    rules?: Record<string, Rule>;
    /** The files that are its own code: all of them when not said. */
    include?: FilePattern[];
    /** Files no tenet looks at, such as what a tool wrote, besides those its packs know of. */
    ignores?: FilePattern[];
    /** Its own tool for a job, or `false` for none. */
    tools?: Partial<Record<Job, Tool | false>>;
}
/** A project with everything its config leaves out worked out. */
export interface Project {
    /** The tenets that wait for a pack the project does not have. */
    waiting: Tenet[];
    repo: Repo;
    /** Only what changed since the last commit is asked about, as for a commit. */
    onlyAffected: boolean;
    /** What is reviewed, when it is a review that asks. */
    changed?: {
        base: string;
        spans: Span[];
    };
    config: Config;
    packs: Pack[];
    /** What it holds to. */
    tenets: Tenet[];
    /** What it turned off, with its reason. */
    off: {
        tenet: Tenet;
        reason: string;
    }[];
    tools: Tool[];
    /** A text with each `{folder}` as this project has it. */
    fill: (text: string) => string;
}
export {};
