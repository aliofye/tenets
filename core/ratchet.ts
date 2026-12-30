import { readIfThere, readRepoFile } from './repoFiles';

/**
 * A rule a project can take on before all its code follows it. It lists the files that still break it and how often: a
 * count may only go down, and a file comes off the list once it is clean. New code follows the rule from the first day.
 */
export type RatchetRule = {
  why: string;
  /** Which files the rule looks at. */
  covers: (file: string) => boolean;
  count: (source: string) => number;
  /** The files that still break it, and how often. */
  still: Record<string, number>;
  /** Files that may always break it, each with the reason. */
  exempt?: Record<string, string>;
};

/** The files that break the rule more often than their entry allows. */
export const breaking = (rule: RatchetRule, files: string[], read: (file: string) => string): string[] => {
  const { covers, count, still, exempt = {} } = rule;
  return files
    .filter((file) => covers(file) && !(file in exempt))
    .flatMap((file) => {
      const found = count(read(file));
      const allowed = still[file] ?? 0;
      return found > allowed ? [`${file}: ${found}, allowed ${allowed}`] : [];
    });
};

/** Entries that can come off the list: the file is gone (`read` gives null) or breaks the rule less often than listed. */
export const stale = ({ count, still }: RatchetRule, read: (file: string) => string | null): string[] =>
  Object.entries(still).flatMap(([file, allowed]) => {
    const source = read(file);
    if (source === null) return [`${file}: gone`];
    const found = count(source);
    return found < allowed ? [`${file}: ${found}, listed ${allowed}`] : [];
  });

/** What a rule finds in the project: the files that break it, and entries of its list to take off. */
export const countProblems = (rule: RatchetRule, files: string[]): string[] => [
  ...breaking(rule, files, readRepoFile).map((broken) => `${broken} (${rule.why})`),
  ...stale(rule, readIfThere).map((entry) => `${entry}, so shorten its list in tenets.config.ts`),
];
