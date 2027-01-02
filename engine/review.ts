import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { changeOf } from './change';
import type { Change } from './change';
import type { Doubt } from './check';
import { isNowhere } from './folders';
import { MADE, needsReview, taught, writeMade } from './guide';
import { fieldsIn } from './json';
import { fileIn } from './paths';
import { isModule } from './repo';
import { withoutPlace } from './source';
import type { Finding, Project, Span, Tenet } from './types';

/** A tenet that a change puts in question, the files that do, and what a check found there and cannot be sure of. */
export interface Question {
  tenet: Tenet;
  files: string[];
  found?: Finding[];
}

/** The files that were reviewed, each with a hash of what it said then. Only this computer needs to know. */
const RECORD = 'reviewed.json';

const hashOf = ({ repo }: Project, file: string): string =>
  createHash('sha256')
    .update(repo.read(file) ?? '')
    .digest('hex');

const reviewedIn = (root: string): Record<string, unknown> => {
  const file = join(root, MADE, RECORD);
  try {
    return existsSync(file) ? fieldsIn(readFileSync(file, 'utf8')) : {};
  } catch (error) {
    // A record that was cut off says nothing was reviewed, and the review is asked for again.
    if (error instanceof SyntaxError) {
      return {};
    }
    throw error;
  }
};

/** The tenets someone has to read a change for, each with the files where it is in question. */
export const questionsFor = ({ tenets, repo, config }: Project, lines: Change['lines']): Question[] => {
  const [own, here] = [new Set(repo.modules), new Set(repo.files)];
  // One that is gone was a module too, and what it exported may be missed.
  const isGone = (file: string) => !here.has(file) && isModule(file);
  const isOwn = (file: string) => own.has(file) || isGone(file);
  return tenets.filter(needsReview).flatMap((tenet) => {
    const { files, changes } = tenet.review ?? {};
    // Code that is not where the tenet looks for it is still known by what it says.
    const isThere = files === undefined || (changes !== undefined && isNowhere(repo, files)) ? isOwn : fileIn(repo.where(files));
    // What finds files by what they say cannot find one that is gone.
    const isAbout = (file: string) => isThere(file) || (typeof files === 'function' && isGone(file));
    const isExempt = fileIn(repo.where(Object.keys(config.rules?.[tenet.id]?.ignores ?? {})));
    const says = changes && withoutPlace(changes);
    const found = Object.keys(lines).filter(
      (file) => isAbout(file) && !isExempt(file) && !repo.isIgnored(file) && (says === undefined || lines[file]?.some((line) => says.test(line)) === true),
    );
    return found.length > 0 ? [{ tenet, files: found }] : [];
  });
};

/** The questions with what the checks found and leave to a reviewer, each under its tenet. */
export const withDoubts = (questions: Question[], doubts: Doubt[]): Question[] => {
  const ids = new Set(questions.map(({ tenet }) => tenet.id));
  // A tenet may have a quick check and a slow one.
  const foundFor = (id: string) => doubts.filter(({ tenet }) => tenet.id === id).flatMap(({ findings }) => findings);
  const others = [...new Map(doubts.filter(({ tenet }) => !ids.has(tenet.id)).map(({ tenet }) => [tenet.id, tenet])).values()];
  return [
    ...questions.map((question) => ({ ...question, found: foundFor(question.tenet.id) })),
    ...others.map((tenet) => {
      const found = foundFor(tenet.id);
      return { tenet, files: [...new Set(found.flatMap(({ file }) => file ?? []))], found };
    }),
  ];
};

/** As many files as help to find the place. */
const SHOWN = 6;
const named = (files: string[]): string => [...files.slice(0, SHOWN), ...(files.length > SHOWN ? [`and ${files.length - SHOWN} more`] : [])].join(', ');

/** As many places as a reviewer can judge one by one. */
const PLACES = 20;
const placed = (found: Finding[]): string[] => [
  ...found.slice(0, PLACES).map(({ file, line, says }) => `    ${[file, line].filter((part) => part !== undefined).join(':')}  ${says}`),
  ...(found.length > PLACES ? [`    and ${found.length - PLACES} more`] : []),
];

/** A tenet to read for, and where. */
const asked = ({ fill, config }: Project, { tenet, files, found = [] }: Question): string =>
  [
    `${fill(taught(tenet, config))} [${tenet.id}]`,
    ...(files.length > 0 ? [`  Look at: ${named(files)}`] : []),
    ...(found.length > 0 ? ['  A check found these, which may be fine:', ...placed(found)] : []),
  ].join('\n');

/** What to tell the agent that made the change, and the reviewer it starts. */
export const briefOf = (project: Project, base: string, questions: Question[], since = ''): string => {
  const files = new Set(questions.flatMap((question) => question.files));
  return [
    `REVIEW YOUR CHANGE. No check can tell whether it keeps ${questions.length === 1 ? 'this tenet' : `these ${questions.length} tenets`}. Do this once, now that the work is finished:`,
    '',
    '1. Start a new agent that may only read, and give it steps 2 and 3 with the list below. It did not write the code, so it reads what is there. If you cannot start one, do it yourself and say so.',
    `2. Read the change: \`git diff ${base.slice(0, 12)}\`, and the files git does not know yet (\`git ls-files -o --exclude-standard\`). Read beyond it only what the change calls, or what calls it, and run no checks or whole test suites: a commit and a push do that.`,
    '3. Go through every tenet below, one by one. Answer each by its id: "holds", or the file and line that break it, with what goes wrong there. Judge only what the change adds or makes worse.',
    '4. A finding is a claim: confirm each in the code, and fix the real ones.',
    `5. Run \`${`bunx tenets review --done ${since}`.trim()}\`. From then on you are asked only about files that change again. Tell the person what was found, and what you did about it.`,
    '',
    `Files in question: ${files.size}`,
    '',
    ...questions.map((question) => asked(project, question)),
  ].join('\n');
};

/** The questions a change still raises: a file that was reviewed raises none until it changes again. */
export const openReview = (project: Project, since?: string): { base: string; questions: Question[]; spans: Span[] } | null => {
  const { root } = project.repo;
  const change = changeOf(root, since);
  if (!change) {
    return null;
  }
  const reviewed = reviewedIn(root);
  const open = Object.entries(change.lines).filter(([file]) => reviewed[file] !== hashOf(project, file));
  const files = new Set(open.map(([file]) => file));
  return { base: change.base, questions: questionsFor(project, Object.fromEntries(open)), spans: change.spans.filter(({ file }) => files.has(file)) };
};

/** Writes down that the change was reviewed as it is now; answers with how many files that is. */
export const markReviewed = (project: Project, since?: string): number => {
  const { root } = project.repo;
  const files = Object.keys(changeOf(root, since)?.lines ?? {});
  writeMade(root, RECORD, `${JSON.stringify(Object.fromEntries(files.map((file) => [file, hashOf(project, file)])), null, 2)}\n`);
  return files.length;
};

/** Every tenet someone has to read for, whatever changed, with what the checks found anywhere and cannot be sure of. */
export const allToReview = (project: Project, doubts: Doubt[] = []): string =>
  withDoubts(
    project.tenets.filter(needsReview).map((tenet) => ({ tenet, files: [] })),
    doubts,
  )
    .map((question) => asked(project, { ...question, files: [] }))
    .join('\n');
