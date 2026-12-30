import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileIn, filledIn } from './paths';
import type { Files, Job, Finding, FilePattern, Folders, Repo } from './types';

/** Code, whichever way it is written. */
export const isCode = (file: string): boolean => /\.[cm]?[jt]sx?$/.test(file);
/** A test, or what helps tests. */
const isTest = (file: string): boolean => /\.(?:test|spec)\.[cm]?[jt]sx?$/.test(file) || /(?:^|\/)__tests__\//.test(file);
/** What is left of a project's code once tests are left out. */
const isModule = (file: string): boolean => isCode(file) && !isTest(file);

type About = { folders: Folders; ignores: FilePattern[]; include?: FilePattern[] | undefined; ask: (job: Job, repo: Repo) => Promise<Finding[]> };
type Disk = Pick<Repo, 'root' | 'files' | 'read'>;

/** What is on disk in a git repo. A file deleted but not committed is still in git's list, and is left out. */
export const diskOf = (root: string): Disk => {
  const listed = execFileSync('git', ['ls-files', '-co', '--exclude-standard'], { cwd: root, encoding: 'utf8', maxBuffer: 2 ** 28, stdio: 'pipe' });
  const read = (file: string) => (existsSync(join(root, file)) ? readFileSync(join(root, file), 'utf8') : null);
  return { root, files: listed.split('\n').filter((file) => file && existsSync(join(root, file))), read };
};

/** Files that are nowhere but here, as if they were a project. */
export const madeUp = (files: Files): Disk => ({ root: '/made-up', files: Object.keys(files), read: (file) => files[file] ?? null });

/** A project's files as the checks see them. */
export const repoOf = ({ root, files, read: readNow }: Disk, { folders, ignores, include, ask }: About): Repo => {
  const texts = new Map<string, string | null>();
  const read = (file: string) => {
    const known = texts.get(file);
    if (known !== undefined) return known;
    const text = readNow(file);
    texts.set(file, text);
    return text;
  };
  const where = (asked: FilePattern[]) => filledIn(folders, asked);
  const isIgnored = fileIn(where(ignores));
  const isOwn = include ? fileIn(where(include)) : () => true;
  const answers = new Map<Job, Promise<Finding[]>>();
  const repo: Repo = {
    root,
    files,
    modules: files.filter((file) => isModule(file) && isOwn(file) && !isIgnored(file)),
    read,
    where,
    isIgnored,
    ask: (job) => {
      const answer = answers.get(job) ?? ask(job, repo);
      answers.set(job, answer);
      return answer;
    },
  };
  return repo;
};
