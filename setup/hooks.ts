import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { hasPart, SHELL, withoutPart, withPart } from './part';

const OWN = '.githooks';
const HUSKY = '.husky';
const SHEBANG = '#!/bin/sh\n';

/** What each hook is for, and the command it runs. */
const HOOKS: Record<string, [about: string, command: string]> = {
  'commit-msg': ['Checks the commit message', 'commit-msg "$1"'],
  'pre-commit': ['Checks the code, and runs the tests that import what changed', 'check --quick'],
  'pre-push': ['Runs every check, the tests too', 'check'],
};

/** Without Tenets there is nothing to check with, and a commit goes through. */
const bodyOf = ([about, command]: [string, string]): string =>
  `# ${about}.
if [ -x node_modules/.bin/tenets ]; then
  node_modules/.bin/tenets ${command} || exit 1
else
  echo "Tenets is not installed here, so nothing was checked" >&2
fi`;

/** All that a hook ever ended in before its part was marked. Any other line is someone's own. */
const OLD = new RegExp(
  `(?:^# (?:${[
    'Checks the commit message: `bun run guide` says how to write one',
    'Checks the code, and runs the tests that import what changed, so what breaks a rule never lands',
    'Runs the quick checks, so code that breaks a rule never lands',
    'Runs every check, the tests too, before anything is pushed',
    'Git tells a hook which repo it is in, which would send any git command of the tests to this one: forget it first',
  ].join(
    '|',
  )})\\.\\n|^unset \\$\\(git rev-parse --local-env-vars\\)\\n)*^(?:exec )?node_modules/\\.bin/tenets (?:check(?: --quick)?|commit-msg "\\$1")(?: </dev/null)?\\n*(?![^])`,
  'm',
);

/** Whether Husky has the project's git hooks. It points git at its own folder, so hooks anywhere else would never run. */
const hasHusky = (root: string): boolean => existsSync(join(root, HUSKY));

interface Hook {
  name: string;
  file: string;
  text: string | undefined;
  body: string;
}

const hooksIn = (root: string, folder: string): Hook[] =>
  Object.entries(HOOKS).map(([hook, what]) => {
    const name = join(folder, hook);
    const file = join(root, name);
    return { name, file, text: existsSync(file) ? readFileSync(file, 'utf8') : undefined, body: bodyOf(what) };
  });

/** Those of both folders: a project may have taken up Husky since. */
const oursIn = (root: string) =>
  [OWN, HUSKY].flatMap((folder) => hooksIn(root, folder)).flatMap(({ text, ...hook }) => (text !== undefined && isOurs(text) ? [{ ...hook, text }] : []));

const isOurs = (text: string): boolean => hasPart(text, SHELL) || OLD.test(text);

/** Whether what is put after this text would run, and as what it is: a hook may be in any language, or leave early. */
const goesOn = (text: string): boolean => {
  const last = text.split('\n').findLast((line) => /^\s*[^#\s]/.test(line)) ?? '';
  return /^(?!#!)|^#!.*\b(?:ba|da|z)?sh\b/.test(text) && !/^\s*(?:exit|exec)\b/.test(last);
};

/** A hook that runs Tenets in lines someone moved or changed. */
const callsIt = (text: string): boolean => /^[^#\n]*\.bin\/tenets /m.test(text);

const git = (root: string, ...args: string[]): string => spawnSync('git', args, { cwd: root, encoding: 'utf8' }).stdout.trim();

/** Where the project's git hooks are when it has some that Tenets knows nothing of: a folder git is pointed at, or the one git starts with. */
const hooksElsewhere = (root: string): string | undefined => {
  const set = git(root, 'config', 'core.hooksPath');
  if (set) {
    return set === OWN ? undefined : set;
  }
  const folder = git(root, 'rev-parse', '--git-path', 'hooks');
  // In a worktree git answers with a whole path.
  const path = resolve(root, folder);
  return folder && existsSync(path) && readdirSync(path).some((name) => !name.endsWith('.sample')) ? folder : undefined;
};

/** Writes the hooks: to the end of what Husky's run, or as files of their own. Answers with what the project had already, which stays as it is. */
export const addHooks = (root: string): string[] => {
  const elsewhere = hasHusky(root) ? undefined : hooksElsewhere(root);
  if (elsewhere !== undefined) {
    return [elsewhere];
  }
  return hooksIn(root, hasHusky(root) ? HUSKY : OWN).flatMap(({ name, file, text, body }) => {
    if (text !== undefined && (isOurs(text) || callsIt(text))) {
      return [];
    }
    if (text !== undefined && !(hasHusky(root) && goesOn(text))) {
      return [name];
    }
    mkdirSync(join(file, '..'), { recursive: true });
    writeFileSync(file, withPart(text ?? (hasHusky(root) ? '' : SHEBANG), body, SHELL) ?? '', { mode: 0o755 });
    return [];
  });
};

/** Has git run the hooks here, unless it runs others: then nothing here checks a commit, which someone has to know. */
const turnOn = (root: string) => {
  if (hasHusky(root) || !hooksIn(root, OWN).some(({ text = '' }) => isOurs(text))) {
    return;
  }
  const elsewhere = hooksElsewhere(root);
  if (elsewhere === undefined) {
    git(root, 'config', 'core.hooksPath', OWN);
  } else {
    console.log(
      `Git runs the hooks in ${elsewhere} here and not those in ${OWN}, so nothing checks a commit. Run \`tenets check --quick\` and \`tenets commit-msg\` from them, or \`git config core.hooksPath ${OWN}\``,
    );
  }
};

/** Brings the hooks that are there up to date, and has git run them. Answers with those someone changed, which stay as they are. */
export const refreshHooks = (root: string): string[] => {
  const kept = oursIn(root).flatMap(({ name, file, text, body }) => {
    const now = withPart(text.replace(OLD, ''), body, SHELL);
    if (now === undefined) {
      return [name];
    }
    if (now !== text) {
      writeFileSync(file, now);
    }
    return [];
  });
  const moved = [OWN, HUSKY].flatMap((folder) => hooksIn(root, folder)).filter(({ text = '' }) => !isOurs(text) && callsIt(text));
  turnOn(root);
  return [...kept, ...moved.map(({ name }) => name)];
};

/** Takes the hooks out, and what the project added to them stays. Answers with those someone changed, which stay whole. */
export const removeHooks = (root: string): string[] => {
  const kept = oursIn(root).flatMap(({ name, file, text }) => {
    const now = withoutPart(text.replace(OLD, ''), SHELL);
    if (now === undefined) {
      return [name];
    }
    if (now.trim() === '' || now.trim() === SHEBANG.trim()) {
      rmSync(file);
    } else {
      writeFileSync(file, now);
    }
    return [];
  });
  const folder = join(root, OWN);
  if (existsSync(folder) && readdirSync(folder).length === 0) {
    rmSync(folder, { recursive: true });
  }
  if (git(root, 'config', '--local', 'core.hooksPath') === OWN && !existsSync(folder)) {
    git(root, 'config', '--local', '--unset', 'core.hooksPath');
  }
  return kept;
};
