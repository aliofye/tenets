import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, lstatSync, mkdirSync, mkdtempSync, readdirSync, realpathSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative, sep } from 'node:path';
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

/** Whether the disk holds something else than what is committed: a file changed since it was staged, or one that was never added. */
const isApart = (git: Git): boolean =>
  git('diff', '--name-only', '--ignore-submodules=all').trim() !== '' || git('ls-files', '-o', '--exclude-standard', ...NOT_INSTALLED).trim() !== '';

/** Where a link in the project leads to, in the copy: another package of the project is the copy's own. */
const targetOf = (path: string, root: string, copy: string): string => {
  if (!lstatSync(path).isSymbolicLink() || !existsSync(path)) return path;
  const inside = relative(root, realpathSync(path));
  return inside.startsWith('..') || inside.split(sep).includes('node_modules') ? path : join(copy, inside);
};

/** Gives the copy what git does not have, such as packages and what a tool made. A folder is one of its own that holds links, since `node_modules/` in a .gitignore means no link. */
const bring = (path: string, root: string, copy: string) => {
  const [from, to] = [join(root, path), join(copy, path)];
  if (path === MADE) return;
  if (!lstatSync(from).isDirectory()) {
    mkdirSync(dirname(to), { recursive: true });
    if (!existsSync(to)) symlinkSync(targetOf(from, root, copy), to);
    return;
  }
  mkdirSync(to, { recursive: true });
  for (const name of readdirSync(from)) {
    const inner = join(path, name);
    // Packages of one owner are in a folder of theirs, and some may be the project's own.
    if (name.startsWith('@') || inner === MADE) bring(inner, root, copy);
    else if (!existsSync(join(to, name))) symlinkSync(targetOf(join(from, name), root, copy), join(to, name));
  }
};

/** What git leaves out, and the repos within this one, which it knows only by name. */
const notInGit = (git: Git): string[] => {
  const ignored = namesIn(git('ls-files', '-z', '-o', '-i', '--exclude-standard', '--directory'));
  const repos = namesIn(git('ls-files', '-z', '-s')).flatMap((line) => (line.startsWith('160000 ') ? [line.slice(line.indexOf('\t') + 1)] : []));
  return [...ignored, ...repos].map((path) => path.replace(/\/$/, ''));
};

/** The commit the new one comes after. Before the first there is none, and an empty one stands in for it. */
const parentOf = (root: string): string => {
  const { status, stdout } = spawnSync('git', ['rev-parse', '--verify', '-q', 'HEAD'], { cwd: root, encoding: 'utf8' });
  if (status === 0) return stdout.trim();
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
  inCopy('checkout-index', '-a', '-q');
  for (const path of notInGit(git)) if (existsSync(join(root, path))) bring(path, root, copy);
};

/**
 * Hands over a copy of the project as it is in the list of files a commit is made from, and takes it away after. Answers with
 * whether there was one: none is made when the disk holds the same, or when git cannot make it, which it then says.
 */
export const withStaged = async (root: string, index: string, use: (copy: string) => Promise<void>): Promise<boolean> => {
  const git = gitIn(root, index);
  if (!isApart(git)) return false;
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
  for (const signal of signals) process.once(signal, stop);
  try {
    try {
      fill(root, git, copy);
    } catch (error) {
      console.log(`What is staged could not be set apart, so the files on disk are checked: ${error instanceof Error ? error.message : String(error)}`);
      return false;
    }
    await use(copy);
    return true;
  } finally {
    for (const signal of signals) process.off(signal, stop);
    clean();
  }
};
