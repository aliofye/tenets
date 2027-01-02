#!/usr/bin/env -S bun --no-env-file
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { check, doubtsIn, messageProblems, reviewProblems, takeBaseline, toldDoubt } from './engine/check';
import { exampleProblems } from './engine/examples';
import { explained, guidesOf, listed, textIn, writeGuides } from './engine/guide';
import { loadProject } from './engine/project';
import { diskOf } from './engine/repo';
import { allToReview, briefOf, markReviewed, openReview, withDoubts } from './engine/review';
import { ruleList, rulesOf } from './engine/ruleList';
import { runTool } from './engine/runTool';
import type { Project } from './engine/types';
import { version } from './package.json';
import { ALWAYS, PACKS } from './packs/all';
import { notesOf, versionNow } from './packs/git/changelog';
import { copyHelper, helperList } from './setup/copy';
import { forgetRepo } from './setup/forgetRepo';
import { update } from './setup/install';
import { migrate } from './setup/migrate';
import { link, packsNamed, plant, unlisted } from './setup/plant';
import { remove } from './setup/remove';
import { withStaged } from './setup/staged';

const root = process.cwd();
const project = async (asked: Parameters<typeof loadProject>[2] = {}) => loadProject(root, ALWAYS, asked);

const help = () => {
  const packs = Object.values(PACKS).map((make) => make());
  console.log(`tenets: what you hold to be true of good code, taught to whoever writes it and checked as it grows

  tenets new <folder> [pack…]    Start a project: in plain TypeScript, unless you name packs
  tenets add <pack…>             Bring packs into the project here, whose own files stay as they are

  tenets check [--quick]         Check what the project holds to. --quick is for a commit: the code, and the tests that import what changed
  tenets baseline [tenet…]       Let past what the project breaks today: from then on it may only get better
  tenets list                    Every tenet here, checked, only taught, or off
  tenets rules                   Every lint rule that is on, and the tenet or preset it comes from
  tenets explain <tenet>         One tenet: why, how, and an example
  tenets guide                   How code is written here
  tenets review [commit]         What to read your change for, where no check can tell. --done: it was reviewed. --all: every tenet
  tenets changelog [version]     Print what the changelog says of a version, for the notes of its release. It fails when that is nothing
  tenets test                    Try the examples of the project's own tenets

  tenets format                  Lay out every file
  tenets setup [pack…]           Which tools make the app, and what to change after
  tenets copy [name] [folder]    Give the project a helper, as code of its own
  tenets link                    Bring its guides, skills and hooks up to date again
  tenets update                  Move to the newest version, bring tenets.config.ts up to it, and see what it finds
  tenets remove [--force]        Take Tenets out again, and leave what is yours. --force: also when its settings are not committed

Packs:
${packs.map(({ name, about }) => `  ${name.padEnd(14)} ${about}`).join('\n')}`);
};

const format = async () => {
  const own = await project();
  const results = await Promise.all(own.tools.flatMap(({ fix }) => (fix ? [runTool(fix(own), root)] : [])));
  for (const { said } of results.filter(({ ok }) => !ok)) {
    console.error(said);
  }
  if (results.some(({ ok }) => !ok)) {
    process.exitCode = 1;
  }
};

/** Lays out the settings a link changed, and nothing else, since someone may be at work on the rest. An install goes on when it cannot. */
const layOut = async (own: Project, files: string[]) => {
  const fixes = own.tools.flatMap(({ job, fix }) => (job === 'format' && fix ? [fix(own, files)] : []));
  for (const { ok, said } of await Promise.all(fixes.map(async (fix) => runTool(fix, root)))) {
    if (!ok) {
      console.log(`Not laid out, so run \`bunx tenets format\`: ${said}`);
    }
  }
};

const start = async ([folder, ...packs]: string[]) => {
  if (folder === undefined || folder === '') {
    help();
    return;
  }
  const target = resolve(folder);
  // Whatever else it becomes, it is written in TypeScript.
  await plant(target, [...new Set([...(packs.length > 0 ? packs : ['typescript']), ...DEFAULTS])], true);
  const { ok, said } = await runTool(['tenets', 'format'], target);
  if (!ok) {
    throw new Error(said);
  }
  const more =
    packs.length > 0
      ? ''
      : ' For a web app, a server and the rest, bring their packs in first: `bunx tenets add react-web hono` (`bunx tenets help` lists them all).';
  console.log(`\n${target} has its tenets and checks.${more} To make the app, run \`bunx tenets setup\` there and follow what it says`);
};

const add = async (packs: string[]) => {
  if (packs.length === 0) {
    help();
    return;
  }
  const kept = await plant(root, packs, false);
  if (kept.length > 0) {
    console.log(
      `These git hooks are your own, so they stay as they are: ${kept.join(', ')}. To have Tenets check each commit, run \`tenets check --quick\` and \`tenets commit-msg\` from them`,
    );
  }
  const { packs: here } = await project();
  const more = DEFAULTS.filter((name) => !here.some((pack) => pack.name === name));
  if (more.length > 0) {
    console.log(`\nA new project starts with these packs too, and here they wait for you to ask: bunx tenets add ${more.join(' ')}`);
  }
  console.log(
    `\nLay the files out with \`bunx tenets format\`, and see what is broken with \`bunx tenets check\`. Too much at once? \`bunx tenets baseline\` lets it past, and from then on it may only get better. What a check cannot be sure of is in \`bunx tenets review --all\`. When your build compiles every file, leave tenets.config.ts out of it. For a part the project doesn't have yet: bunx tenets setup ${packs.join(' ')}`,
  );
};

/** What a new project starts with besides its stack: each can be taken out of its config again. */
const DEFAULTS = ['structure', 'style', 'testing', 'security'];

/** Names what no check can tell, for the change at hand. */
const handOver = (here: Project) => {
  const { questions, spans } = openReview(here) ?? { questions: [], spans: [] };
  if (questions.length + spans.length > 0) {
    console.log(`Once the whole work is finished, have it reviewed: \`bunx tenets review\` says how, and what the checks could not be sure of`);
  }
};

const reviewAll = async (here: Project) => {
  console.log(allToReview(here, [...(await doubtsIn(here, false)), ...(await doubtsIn(here, true))]));
};

const reviewSince = async (here: Project, since?: string) => {
  const open = openReview(here, since);
  if (!open) {
    throw new Error('Git cannot say what your change starts from: there is no such commit, none yet, or this is a clone without its history');
  }
  const changed = await project({ changed: { base: open.base, spans: open.spans } });
  // Once a change was reviewed, nothing in it is in question.
  const isOpen = open.questions.length + open.spans.length > 0;
  const questioned = open.questions.map(({ tenet }) => tenet);
  const questions = withDoubts(open.questions, isOpen ? await doubtsIn(changed, false, questioned) : []);
  if (questions.length > 0) {
    console.log(briefOf(here, open.base, questions, since));
  }
  // The reviewer can begin with the list while the tests run. They are timed before bugs are tried on them, which takes all the computer has.
  const slow = isOpen ? await doubtsIn(changed, true, questioned) : [];
  const weak = [...slow.map((doubt) => toldDoubt(doubt, changed)), ...(await reviewProblems(changed))];
  if (weak.length > 0) {
    console.log(`\nWHAT TOOK LONGER TO CHECK, while the reviewer reads:\n\n${weak.join('\n\n')}`);
  }
  if (questions.length + weak.length > 0) {
    return;
  }
  console.log(
    `Nothing to review since ${open.base.slice(0, 12)}. If your work is in commits on the main branch already, name the one before it: \`bunx tenets review <commit>\``,
  );
};

const review = async (args: string[]) => {
  const here = await project();
  const since = args.find((arg) => !arg.startsWith('--'));
  if (args.includes('--done')) {
    console.log(`Reviewed as they are now: ${markReviewed(here, since)} files`);
    return;
  }
  await (args.includes('--all') ? reviewAll(here) : reviewSince(here, since));
};

const checkAll = async (args: string[]) => {
  const isQuick = args.includes('--quick');
  const here = await project({ onlyAffected: isQuick });
  writeGuides(here);
  if (!(await check(here))) {
    process.exitCode = 1;
  }
  // A commit says only what stops it. The rest is for a push, or for whoever asks.
  else if (!isQuick) {
    handOver(here);
  }
  if (isQuick) {
    return;
  }
  const found = unlisted(here.repo.read, here.packs).map(({ name }) => name);
  if (found.length > 0) {
    console.log(`This project uses ${found.join(' and ')}, which its packs don't cover yet: bunx tenets add ${found.join(' ')}`);
  }
};

/** Checks what a commit holds, in a copy where the disk says something else. */
const checkCommit = async (index: string, args: string[]) => {
  const inCopy = await withStaged(root, index, async (copy) => {
    const { ok, said } = await runTool([process.execPath, '--no-env-file', import.meta.path, 'check', ...args], copy);
    console.log(said.replaceAll(copy, root));
    if (!ok) {
      process.exitCode = 1;
    }
  });
  if (!inCopy) {
    await checkAll(args);
  }
};

const setup = async (names: string[]) => {
  const here = await project();
  const packs = names.length > 0 ? packsNamed(names) : here.packs;
  const { fill } = names.length > 0 ? { fill: (text: string) => text } : here;
  if (!here.packs.some(({ name }) => name === 'structure')) {
    console.log('The paths below are those of the layout Tenets starts a project with. This project has its own: put each file where such code goes here.\n');
  }
  console.log(
    packs
      .map((pack) => fill(textIn(pack, 'setup.md')))
      .filter(Boolean)
      .join('\n\n'),
  );
};

const tryExamples = async () => {
  const { packs, config } = await project();
  // The packs' own examples are tried where the packs are made.
  const own = (config.tenets ?? []).filter(({ example }) => example);
  if (own.length === 0) {
    console.log('None of the tenets in tenets.config.ts has an example to try');
    return;
  }
  const results = await Promise.all(own.map(async (tenet) => exampleProblems(tenet, packs, config.folders)));
  const problems = results.flat();
  if (problems.length === 0) {
    console.log(`Examples that are right: ${own.length}`);
    return;
  }
  process.exitCode = 1;
  console.log(problems.join('\n'));
};

const commitMessage = async ([file]: string[]) => {
  if (file === undefined) {
    throw new Error('commit-msg: give the file with the message');
  }
  const problems = await messageProblems(await project(), readFileSync(file, 'utf8'));
  if (problems.length > 0) {
    console.error(problems.map(({ says }) => says).join('\n\n'));
  }
  if (problems.some(({ stops }) => stops)) {
    process.exitCode = 1;
  }
};

/** Where a helper goes when nobody says: the folder for such code, in a project that holds to a layout. */
const helperFolder = async (): Promise<string | undefined> => {
  const { packs, repo } = await project();
  return packs.some(({ name }) => name === 'structure') ? repo.where(['{util}']).at(0) : undefined;
};

const copy = async ([helper, folder]: string[]) => {
  if (helper === undefined) {
    console.log(`Helpers to copy, with \`tenets copy <name> <folder>\`:\n${helperList()}`);
    return;
  }
  const { wrote, kept } = copyHelper(root, helper, folder ?? (await helperFolder()));
  if (kept.length > 0) {
    console.log(`Already there, so left as they were: ${kept.join(', ')}`);
  }
  console.log(wrote.length > 0 ? `Yours from now on: ${wrote.join(', ')}` : 'Nothing to copy');
};

const showing = (text: (here: Project, args: string[]) => string) => async (args: string[]) => {
  console.log(text(await project(), args));
};

const changelog = ([asked]: string[]) => {
  const disk = diskOf(root);
  const wanted = asked?.replace(/^v(?=\d)/, '') ?? versionNow(disk);
  if (wanted === undefined) {
    throw new Error('Which version? This commit has no tag such as v1.2.0, and package.json names none that is published: `tenets changelog 1.2.0`');
  }
  const notes = notesOf(disk, wanted);
  if (notes === undefined) {
    throw new Error(`No changelog here has a section for ${wanted}`);
  }
  console.log(notes);
};

const COMMANDS: Record<string, (args: string[]) => unknown> = {
  new: start,
  add,
  check: checkAll,
  baseline: async (asked) => {
    const count = await takeBaseline(await project(), asked);
    console.log(`tenets.baseline.json lets ${count} old breaks past. Commit it: each count may only go down`);
  },
  list: showing(listed),
  rules: async () => {
    console.log(ruleList(await rulesOf(await project())));
  },
  explain: showing((here, [id = '']) => explained(here, id)),
  guide: showing((here) =>
    guidesOf(here)
      .map(({ text }) => text)
      .join('\n\n'),
  ),
  review,
  changelog,
  test: tryExamples,
  format,
  setup,
  copy,
  link: async () => {
    // First, since a config that speaks of what is gone cannot be read.
    const migrated = migrate(root);
    const here = await project();
    for (const file of link(here)) {
      console.log(`${file}: Tenets' part was changed by hand, so it stays as it is, and no update reaches it`);
    }
    if (migrated.length === 0) {
      return;
    }
    console.log(`Changed: ${migrated.join(', ')}`);
    // What was added there is not laid out yet, which the check would stop at.
    await layOut(
      here,
      migrated.filter((file) => !file.endsWith('.md')),
    );
  },
  update: () => {
    update(root);
  },
  remove: (args) => {
    remove(root, args.includes('--force'));
  },
  'commit-msg': commitMessage,
};

/** The options a command takes. It is refused any other, since whoever asks for `--dry-run` must not get the real thing. */
const OPTIONS: Record<string, string[]> = { check: ['--quick'], review: ['--all', '--done'], remove: ['--force'] };

const refuseUnknown = (name: string, args: string[]) => {
  const known = OPTIONS[name] ?? [];
  const unknown = args.find((arg) => arg.startsWith('-') && !known.includes(arg));
  if (unknown === undefined) {
    return;
  }
  const more = known.length > 0 ? `It has ${known.join(' and ')}` : 'It has none';
  throw new Error(`tenets ${name} has no option ${unknown}. ${more}. Nothing was done: \`tenets --help\` says what there is`);
};

const HELP = new Set(['', 'help', '--help', '-h']);
const VERSION = new Set(['--version', '-v']);

const run = async ([name = '', ...args]: string[]) => {
  if (HELP.has(name) || args.some((arg) => HELP.has(arg) && arg.startsWith('-'))) {
    help();
    return;
  }
  if (VERSION.has(name)) {
    console.log(version);
    return;
  }
  const command = COMMANDS[name];
  if (!command) {
    throw new Error(`There is no \`tenets ${name}\`, so nothing was done: \`tenets --help\` says what there is`);
  }
  refuseUnknown(name, args);
  // Git says which list of files a commit is made from, and only to its hooks.
  const index = process.env.GIT_INDEX_FILE;
  forgetRepo();
  return name === 'check' && index !== undefined ? checkCommit(index, args) : command(args);
};

try {
  await run(process.argv.slice(2));
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
