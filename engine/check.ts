import { type Baseline, beyond, nextBaseline, readBaseline, writeBaseline } from './baseline';
import { byPlace, toldNowhere, toldUnseen, toldWaiting } from './folders';
import { fileIn } from './paths';
import type { Check, Finding, Project, Tenet } from './types';

/** What came of checking one tenet. A `fault` is a check that couldn't run, which says nothing of the code. */
type Result = { tenet: Tenet; findings: Finding[]; fault?: string };

export const checksOf = ({ check = [] }: Tenet): Check[] => [check].flat();

/** Whether a tool looked at only what a change affects, which says nothing of the rest. */
const isPart = ({ onlyAffected }: Project, tenet: Tenet): boolean =>
  onlyAffected && checksOf(tenet).some(({ job, slow = false, onReview = false }) => (slow || onReview) && job !== undefined);

/** Without the files the project ignores, and with those it no longer needs to. */
const withoutIgnored = (project: Project, tenet: Tenet, findings: Finding[]): Finding[] => {
  const { config, repo } = project;
  const ignored = Object.keys(config.rules?.[tenet.id]?.ignores ?? {}).map((pattern) => ({ pattern, isIn: fileIn(repo.where([pattern])) }));
  const unused = isPart(project, tenet) ? [] : ignored.filter(({ isIn }) => !findings.some(({ file }) => file !== undefined && isIn(file)));
  return [
    ...findings.filter(({ file }) => file === undefined || !ignored.some(({ isIn }) => isIn(file))),
    ...unused.map(({ pattern }) => ({ file: pattern, says: 'breaks it no more: take it out of `ignores` in tenets.config.ts' })),
  ];
};

const resultOf = async (project: Project, tenet: Tenet): Promise<Result> => {
  try {
    const found = await Promise.all(checksOf(tenet).map(async ({ finds, onCommit, onReview }) => (onCommit || onReview ? [] : finds(project.repo))));
    const unique = new Map(found.flat().map((finding) => [JSON.stringify(finding), finding]));
    const inOrder = [...unique.values()].toSorted((one, two) => (one.file ?? '').localeCompare(two.file ?? '') || (one.line ?? 0) - (two.line ?? 0));
    return { tenet, findings: withoutIgnored(project, tenet, inOrder) };
  } catch (error) {
    return { tenet, findings: [], fault: error instanceof Error ? error.message : String(error) };
  }
};

/** Every tenet with a check, the quick ones or the slow. A tenet with quick and slow ones waits for the slow. */
const tenetsToCheck = ({ tenets }: Project, isSlow: boolean): Tenet[] =>
  tenets.filter(
    (tenet) => checksOf(tenet).some(({ onCommit, onReview }) => !onCommit && !onReview) && checksOf(tenet).some(({ slow = false }) => slow) === isSlow,
  );

/** The slow ones to run now: for a commit only those whose tool can look at just what the change affects. */
const slowOnes = (project: Project): Tenet[] => {
  const canNarrow = ({ slow = false, job }: Check) => !slow || project.tools.some((tool) => tool.job === job && tool.incremental === true);
  return tenetsToCheck(project, true).filter((tenet) => !project.onlyAffected || checksOf(tenet).every(canNarrow));
};

const resultsOf = (project: Project, tenets: Tenet[]): Promise<Result[]> => Promise.all(tenets.map((tenet) => resultOf(project, tenet)));

const placeOf = ({ file, line }: Finding): string => (file === undefined ? '' : `${file}${line === undefined ? '' : `:${line}`}  `);
const indented = (text: string, by: number): string => text.replace(/^/gm, ' '.repeat(by));

/** A broken tenet as text: what it holds, why, how to keep it, and where it is broken. */
const told = ({ tenet: { id, says, why, how }, findings }: Result, { fill }: Project, isWarning: boolean): string => {
  const about = [`${isWarning ? 'Warning' : '✗'} ${id}: ${fill(says)}`, indented(`Why: ${fill(why)}`, 2), ...(how ? [indented(`How: ${fill(how)}`, 2)] : [])];
  return [...about, '', ...findings.map((finding) => indented(`${placeOf(finding)}${finding.says}`, 4))].join('\n');
};

const warnsOnly = ({ config }: Project, { id, severity }: Tenet): boolean => (config.rules?.[id]?.severity ?? severity) === 'warn';

const packOf = ({ id }: Tenet): string => id.split('/')[0] ?? '';

/** Prints a line for each pack, then each tenet that is broken; answers with how many of them fail the check. */
const report = (project: Project, results: Result[], baseline: Baseline | null): number => {
  const left = results.map((result) => ({ ...result, findings: beyond(result.findings, baseline?.[result.tenet.id], isPart(project, result.tenet)) }));
  const broken = left.filter(({ findings }) => findings.length > 0);
  const failed = broken.filter(({ tenet }) => !warnsOnly(project, tenet));
  const faults = [...new Set(left.flatMap(({ fault }) => fault ?? []))];
  for (const pack of new Set(left.map(({ tenet }) => packOf(tenet)))) {
    const own = (list: Result[]) => list.filter(({ tenet }) => packOf(tenet) === pack).length;
    const wrong = own(failed) + left.filter(({ tenet, fault }) => packOf(tenet) === pack && fault !== undefined).length;
    console.log(`${wrong > 0 ? '✗' : '✓'} ${pack.padEnd(16)} ${wrong > 0 ? `${wrong} of ${own(left)} broken` : `${own(left)} checked`}`);
  }
  for (const result of broken) console.log(`\n${told(result, project, warnsOnly(project, result.tenet))}`);
  for (const fault of faults) console.log(`\n✗ A check could not run\n${indented(fault, 4)}`);
  if (broken.length > 0 || faults.length > 0) console.log('');
  return failed.length + faults.length;
};

/**
 * Checks what the project holds to, and answers whether all of it holds. The slow checks run once the quick ones hold: what is
 * about to be mended is not worth testing yet, and tests can time out on a busy computer.
 */
export const check = async (project: Project): Promise<boolean> => {
  const start = performance.now();
  const baseline = readBaseline(project.repo.root);
  const { here, nowhere } = byPlace(project, tenetsToCheck(project, false));
  const quick = await resultsOf(project, here);
  const brokenQuick = report(project, quick, baseline);
  const waiting = slowOnes(project);
  const slow = brokenQuick > 0 ? [] : await resultsOf(project, waiting);
  if (slow.length < waiting.length) console.log(`Not run until these hold: ${waiting.map(({ id }) => id).join(', ')}`);
  const left = tenetsToCheck(project, true).filter((tenet) => !waiting.includes(tenet));
  if (left.length > 0) console.log(`Left for a push: ${left.map(({ id }) => id).join(', ')}`);
  for (const unseen of [toldNowhere(project, nowhere), toldUnseen(nowhere), toldWaiting(project)]) if (unseen !== undefined) console.log(unseen);
  const broken = brokenQuick + (slow.length > 0 ? report(project, slow, baseline) : 0);
  const took = `${((performance.now() - start) / 1000).toFixed(1)}s`;
  const all = quick.length + slow.length;
  console.log(
    broken > 0 ? `\n${broken} of ${all} checked tenets ${broken === 1 ? 'is' : 'are'} broken (${took})` : `\nAll ${all} checked tenets hold (${took})`,
  );
  return broken === 0;
};

/** What is wrong with a commit's message, as text to show, or nothing. */
export const messageProblems = async (project: Project, message: string): Promise<string[]> => {
  const repo = { ...project.repo, files: ['COMMIT_MSG'], modules: [], read: (file: string) => (file === 'COMMIT_MSG' ? message : null) };
  const results = project.tenets.map(async (tenet) => {
    const asked = checksOf(tenet).filter(({ onCommit }) => onCommit);
    const findings = (await Promise.all(asked.map(async ({ finds }) => finds(repo)))).flat();
    return findings.length > 0 ? [told({ tenet, findings: findings.map(({ says }) => ({ says })) }, project, false)] : [];
  });
  return (await Promise.all(results)).flat();
};

/** What the checks for a review find in the change, as text to show. One that could not run says so, and leaves the rest of the review as it is. */
export const reviewProblems = async (project: Project): Promise<string[]> => {
  const asked = project.tenets.flatMap((tenet) => checksOf(tenet).flatMap(({ onReview, finds }) => (onReview ? [{ tenet, finds }] : [])));
  const all = asked.map(async ({ tenet, finds }) => {
    try {
      const findings = withoutIgnored({ ...project, onlyAffected: true }, tenet, await finds(project.repo));
      return findings.length > 0 ? [told({ tenet, findings }, project, warnsOnly(project, tenet))] : [];
    } catch (error) {
      return [`✗ ${tenet.id} could not be checked\n${indented(error instanceof Error ? error.message : String(error), 4)}`];
    }
  });
  return (await Promise.all(all)).flat();
};

/** Writes down what the project breaks today, or lowers what is written; answers with how many breaks that lets past. */
export const takeBaseline = async (project: Project, asked: string[]): Promise<number> => {
  const { root } = project.repo;
  const results = [...(await resultsOf(project, tenetsToCheck(project, false))), ...(await resultsOf(project, tenetsToCheck(project, true)))];
  const fault = results.find((result) => result.fault !== undefined)?.fault;
  if (fault !== undefined) throw new Error(`Nothing is written, since a check could not run:\n${fault}`);
  const next = nextBaseline(readBaseline(root), Object.fromEntries(results.map(({ tenet, findings }) => [tenet.id, findings])), asked);
  writeBaseline(root, next);
  return Object.values(next)
    .flatMap((files) => Object.values(files))
    .reduce((sum, count) => sum + count, 0);
};
