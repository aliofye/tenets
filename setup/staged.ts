import { execFileSync, spawnSync } from 'node:child_process';
import { constants, copyFileSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readdirSync, readlinkSync, realpathSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { MADE } from '../engine/guide';
import { NOT_INSTALLED } from '../engine/repo';

type Git = (...args: string[]) => string;

const gitIn =
  (cwd: string, index?: string): Git =>
  (...args) =>
    execFileSync('git', args, {
      cwd,
      encoding: 'utf8',
      maxBuffer: 2 ** 28,
      stdio: ['ignore', 'pipe', 'pipe'],
      env: { ...process.env, ...(index !== undefined && { GIT_INDEX_FILE: index }) },
    });

const namesIn = (listed: string): string[] => listed.split('\0').filter(Boolean);

const CONFIG = 'tenets.config.ts';
const PACKAGES = 'node_modules';
const CODE = /\.[cm]?[jt]sx?$/;

/** Whether the disk holds something else than what is committed: a file changed since it was staged, or one that was never added. */
const isApart = (git: Git): boolean =>
  git('diff', '--name-only', '--ignore-submodules=all').trim() !== '' || git('ls-files', '-o', '--exclude-standard', ...NOT_INSTALLED).trim() !== '';

const isThere = (path: string): boolean => lstatSync(path, { throwIfNoEntry: false }) !== undefined;
const isFolder = (path: string): boolean => lstatSync(path).isDirectory();

/** Whether path, or a folder it is in, is packages. */
const isInstalled = (path: string): boolean => path.split(sep).includes(PACKAGES);

/** Whether there is code in it that is no package. */
const holdsCode = (path: string): boolean =>
  isFolder(path) ? readdirSync(path).some((name) => name !== PACKAGES && holdsCode(join(path, name))) : CODE.test(path) && !lstatSync(path).isSymbolicLink();

/** Where a link in the project leads to, in the copy: another package of the project is the copy's own. */
const targetOf = (path: string, root: string, copy: string): string => {
  if (!lstatSync(path).isSymbolicLink() || !existsSync(path)) {
    return path;
  }
  const inside = relative(root, realpathSync(path));
  return inside.startsWith('..') || isInstalled(inside) ? path : join(copy, inside);
};

/** Where the copy is made from, and what git named there to bring. */
interface Copying {
  root: string;
  copy: string;
  named: Set<string>;
}

/**
 * Whether a folder is one of its own in the copy, and what is in it brought one by one: one git named, since `dist/` in a
 * .gitignore means no link, the packages of one owner, some of which may be the project's own, and one with code.
 */
const isOpened = (path: string, { root, named }: Copying): boolean =>
  isFolder(join(root, path)) && (named.has(path) || basename(path).startsWith('@') || (!isInstalled(path) && holdsCode(join(root, path))));

/**
 * Gives the copy what git does not have, such as packages and what a tool made. Most is a link. Code is copied, since it imports
 * what is beside it, and through a link that would be the project's.
 */
const bring = (path: string, copying: Copying) => {
  const { root, copy } = copying;
  const [from, to] = [join(root, path), join(copy, path)];
  if (path === MADE || !isThere(from)) {
    return;
  }
  if (isOpened(path, copying)) {
    mkdirSync(to, { recursive: true });
    for (const name of readdirSync(from)) {
      bring(join(path, name), copying);
    }
    return;
  }
  if (isThere(to)) {
    return;
  }
  mkdirSync(dirname(to), { recursive: true });
  if (!isInstalled(path) && !isFolder(from) && holdsCode(from)) {
    copyFileSync(from, to, constants.COPYFILE_FICLONE);
  } else {
    symlinkSync(targetOf(from, root, copy), to);
  }
};

/** What git lists of one kind, by path: a link, or a repo within this one. */
const ofMode = (git: Git, mode: string): string[] =>
  namesIn(git('ls-files', '-z', '-s')).flatMap((line) => (line.startsWith(`${mode} `) ? [line.slice(line.indexOf('\t') + 1)] : []));

/** What git leaves out, packages it was not told to, and the repos within this one, which it knows only by name. */
const notInGit = (git: Git): string[] => {
  const ignored = namesIn(git('ls-files', '-z', '-o', '-i', '--exclude-standard', '--directory'));
  const packages = namesIn(git('ls-files', '-z', '-o', '--exclude-standard', '--directory')).filter((path) => basename(path) === PACKAGES);
  return [...ignored, ...packages, ...ofMode(git, '160000')].map((path) => path.replace(/\/$/, ''));
};

/** Has a link that leads out of the project lead there from the copy too. */
const keepLinks = (git: Git, root: string, copy: string) => {
  for (const path of ofMode(git, '120000').filter((one) => isThere(join(copy, one)))) {
    const to = readlinkSync(join(copy, path));
    const target = resolve(dirname(join(root, path)), to);
    if (isAbsolute(to) || !relative(root, target).startsWith('..')) {
      continue;
    }
    rmSync(join(copy, path));
    symlinkSync(target, join(copy, path));
  }
};

/** What a project that has only some of its folders on disk leaves out. */
const leftOut = (git: Git, root: string): string[] =>
  namesIn(git('ls-files', '-z', '-t')).flatMap((line) => (line.startsWith('S ') && !isThere(join(root, line.slice(2))) ? [line.slice(2)] : []));

/** The commit the new one comes after. Before the first there is none, and an empty one stands in for it. */
const parentOf = (root: string): string => {
  const { status, stdout } = spawnSync('git', ['rev-parse', '--verify', '-q', 'HEAD'], { cwd: root, encoding: 'utf8' });
  if (status === 0) {
    return stdout.trim();
  }
  const git = gitIn(root);
  const nothing = git('hash-object', '-t', 'tree', '-w', '--stdin').trim();
  return git('-c', 'user.name=tenets', '-c', 'user.email=tenets@localhost', 'commit-tree', nothing, '-m', 'nothing yet').trim();
};

const fill = (root: string, git: Git, copy: string) => {
  const tree = git('write-tree').trim();
  // Without a checkout, git runs no hook of the project's for it.
  git('worktree', 'add', '-q', '--detach', '--no-checkout', copy, parentOf(root));
  const inCopy = gitIn(copy);
  inCopy('read-tree', tree);
  execFileSync('git', ['update-index', '--skip-worktree', '-z', '--stdin'], { cwd: copy, input: leftOut(git, root).join('\0') });
  // On as many cores as there are.
  inCopy('-c', 'checkout.workers=0', 'checkout-index', '-a', '-q');
  keepLinks(git, root, copy);
  const named = new Set(notInGit(git));
  for (const path of named) {
    bring(path, { root, copy, named });
  }
};

/** Whether the copy could be made, and says why when it could not. */
const isFilled = (root: string, git: Git, copy: string): boolean => {
  try {
    fill(root, git, copy);
    return true;
  } catch (error) {
    console.log(`What is staged could not be set apart, so the files on disk are checked: ${error instanceof Error ? error.message : String(error)}`);
    return false;
  }
};

/**
 * Hands over a copy of the project as it is in the list of files a commit is made from, and takes it away after. Answers with
 * whether there was one: none is made when the disk holds the same, when the config is not in git yet, or when git cannot make
 * it, which it then says. Git names that list from the top of the repo, which the project may be a folder of.
 */
export const withStaged = async (project: string, index: string, use: (copy: string) => Promise<void>): Promise<boolean> => {
  const [root = project, inside = ''] = gitIn(project)('rev-parse', '--show-toplevel', '--show-prefix').split('\n');
  const git = gitIn(root, resolve(root, index));
  if (!isApart(git) || git('ls-files', '--', join(inside, CONFIG)) === '') {
    return false;
  }
  const copy = realpathSync(mkdtempSync(join(tmpdir(), 'tenets-commit-')));
  const clean = () => {
    // Links go, and what they lead to stays.
    spawnSync('git', ['worktree', 'remove', '--force', copy], { cwd: root });
    rmSync(copy, { recursive: true, force: true });
  };
  const stop = () => {
    clean();
    process.exit(130);
  };
  const signals = ['SIGINT', 'SIGTERM', 'SIGHUP'] as const;
  for (const signal of signals) {
    process.once(signal, stop);
  }
  try {
    if (!isFilled(root, git, copy)) {
      return false;
    }
    await use(resolve(copy, inside));
    return true;
  } finally {
    for (const signal of signals) {
      process.off(signal, stop);
    }
    clean();
  }
};
