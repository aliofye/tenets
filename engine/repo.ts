import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileIn, filledIn } from './paths';
import { TESTS } from './testFiles';
import type { FilePattern, Files, Finding, Folders, Job, Repo, Where } from './types';

/** Code, whichever way it is written. */
export const isCode = (file: string): boolean => /\.[cm]?[jt]sx?$/.test(file);
/** A test, or what helps tests. */
const isTest = fileIn(TESTS);
/** What is left of a project's code once tests are left out. */
export const isModule = (file: string): boolean => isCode(file) && !isTest(file);

interface About {
  folders: Folders;
  ignores: FilePattern[];
  include?: FilePattern[] | undefined;
  ask: (job: Job, repo: Repo) => Promise<Finding[]>;
}
type Disk = Pick<Repo, 'root' | 'files' | 'read'>;

/** Has git leave installed packages out, also where a project forgot to ignore them: nobody here wrote those. */
export const NOT_INSTALLED = ['--', ':(exclude,glob)**/node_modules/**'];

/** What is on disk in a git repo. A file deleted but not committed is still in git's list, and is left out. */
export const diskOf = (root: string): Disk => {
  const listed = execFileSync('git', ['ls-files', '-z', '-co', '--exclude-standard', ...NOT_INSTALLED], {
    cwd: root,
    encoding: 'utf8',
    maxBuffer: 2 ** 28,
    stdio: 'pipe',
  });
  // A link to a folder, or a repo within this one, is listed as a file and has no text.
  const read = (file: string) => (statSync(join(root, file), { throwIfNoEntry: false })?.isFile() === true ? readFileSync(join(root, file), 'utf8') : null);
  return { root, files: listed.split('\0').filter((file) => file !== '' && existsSync(join(root, file))), read };
};

/** Files that are nowhere but here, as if they were a project. */
export const madeUp = (files: Files): Disk => ({ root: '/made-up', files: Object.keys(files), read: (file) => files[file] ?? null });

/** A project's files as the checks see them. */
export const repoOf = ({ root, files, read: readNow }: Disk, { folders, ignores, include, ask }: About): Repo => {
  const texts = new Map<string, string | null>();
  const read = (file: string) => {
    const known = texts.get(file);
    if (known !== undefined) {
      return known;
    }
    const text = readNow(file);
    texts.set(file, text);
    return text;
  };
  const where = (asked: Where): FilePattern[] => (typeof asked === 'function' ? asked(repo) : filledIn(folders, asked));
  const isIgnored = fileIn(filledIn(folders, ignores));
  const isOwn = include ? fileIn(filledIn(folders, include)) : () => true;
  const answers = new Map<Job, Promise<Finding[]>>();
  const repo: Repo = {
    root,
    files,
    modules: files.filter((file) => isModule(file) && isOwn(file) && !isIgnored(file)),
    read,
    folders,
    where,
    isIgnored,
    ask: async (job) => {
      const answer = answers.get(job) ?? ask(job, repo);
      answers.set(job, answer);
      return answer;
    },
  };
  return repo;
};
