import { beyond, nextBaseline, readBaseline, writeBaseline } from './baseline';
import type { Baseline } from './baseline';
import { byPlace, toldNowhere, toldUnseen, toldWaiting } from './folders';
import { fileIn } from './paths';
import type { Check, Config, Finding, Project, Tenet } from './types';

/** What came of checking one tenet. A `fault` is a check that couldn't run, which says nothing of the code. */
interface Result {
  tenet: Tenet;
  findings: Finding[];
  fault?: string;
}

export const checksOf = ({ check = [] }: Tenet): Check[] => [check].flat();

/** Whether what a check finds is for a reviewer to judge, since it may be fine. What the project says of the tenet comes first. */
const isUnsure = (tenet: Tenet, check: Check, { rules }: Pick<Config, 'rules'> = {}): boolean =>
  (rules?.[tenet.id]?.severity ?? check.severity ?? tenet.severity) === 'warn';

/** The checks of a tenet that can stop someone. */
export const sureChecksOf = (tenet: Tenet, config?: Pick<Config, 'rules'>): Check[] => checksOf(tenet).filter((check) => !isUnsure(tenet, check, config));

/** Those that run for a commit or a push. */
const stopping = ({ config }: Project, tenet: Tenet): Check[] =>
  sureChecksOf(tenet, config).filter(({ onCommit = false, onReview = false }) => !onCommit && !onReview);

/** Those to run now: for a commit the quick ones, and a slow one only when its tool can look at just what the change affects. */
const askedNow = (project: Project, tenet: Tenet): Check[] => {
  const canNarrow = ({ slow = false, job }: Check) => !slow || project.tools.some((tool) => tool.job === job && tool.incremental === true);
  return stopping(project, tenet).filter((one) => !project.onlyAffected || canNarrow(one));
};

/** Whether only some of its checks ran, or a tool looked at only what a change affects, which says nothing of the rest. */
const isPart = (project: Project, tenet: Tenet): boolean =>
  project.onlyAffected &&
  (askedNow(project, tenet).length < stopping(project, tenet).length ||
    checksOf(tenet).some(({ job, slow = false, onReview = false }) => (slow || onReview) && job !== undefined));

/** Without the files the project ignores, and with those it no longer needs to. */
const withoutIgnored = (project: Project, tenet: Tenet, findings: Finding[], asked: Check[]): Finding[] => {
  const { config, repo } = project;
  const ignored = Object.keys(config.rules?.[tenet.id]?.ignores ?? {}).map((pattern) => ({ pattern, isIn: fileIn(repo.where([pattern])) }));
  // One of its checks may not have been asked.
  const isAll = !isPart(project, tenet) && asked.length === checksOf(tenet).length;
  const unused = isAll ? ignored.filter(({ isIn }) => !findings.some(({ file }) => file !== undefined && isIn(file))) : [];
  return [
    ...findings.filter(({ file }) => file === undefined || !ignored.some(({ isIn }) => isIn(file))),
    ...unused.map(({ pattern }) => ({ file: pattern, says: 'breaks it no more: take it out of `ignores` in tenets.config.ts' })),
  ];
};

const resultOf = async (project: Project, tenet: Tenet, checks = askedNow(project, tenet)): Promise<Result> => {
  try {
    const found = await Promise.all(checks.map(async ({ finds }) => finds(project.repo)));
    const unique = new Map(found.flat().map((finding) => [JSON.stringify(finding), finding]));
    const inOrder = [...unique.values()].toSorted((one, two) => (one.file ?? '').localeCompare(two.file ?? '') || (one.line ?? 0) - (two.line ?? 0));
    return { tenet, findings: withoutIgnored(project, tenet, inOrder, checks) };
  } catch (error) {
    return { tenet, findings: [], fault: error instanceof Error ? error.message : String(error) };
  }
};

/** Every tenet with a check that can stop someone, the quick ones or the slow. A tenet with quick and slow ones waits for the slow. */
const tenetsToCheck = (project: Project, isSlow: boolean): Tenet[] =>
  project.tenets.filter((tenet) => {
    const checks = askedNow(project, tenet);
    return checks.length > 0 && checks.some(({ slow = false }) => slow) === isSlow;
  });

const resultsOf = async (project: Project, tenets: Tenet[]): Promise<Result[]> => Promise.all(tenets.map(async (tenet) => resultOf(project, tenet)));

const placeOf = ({ file, line }: Finding): string => (file === undefined ? '' : `${file}${line === undefined ? '' : `:${line}`}  `);
/** Goes before a tenet that a check cannot be sure is broken. */
const DOUBTED = 'May break';

const indented = (text: string, by: number): string => text.replaceAll(/^/gm, ' '.repeat(by));

/** A broken tenet as text: what it holds, why, how to keep it, and where it is broken. */
const told = ({ tenet: { id, says, why, how }, findings }: Result, { fill }: Project, mark = '✗'): string => {
  const about = [`${mark} ${id}: ${fill(says)}`, indented(`Why: ${fill(why)}`, 2), ...(how === undefined ? [] : [indented(`How: ${fill(how)}`, 2)])];
  return [...about, '', ...findings.map((finding) => indented(`${placeOf(finding)}${finding.says}`, 4))].join('\n');
};

/** Prints each tenet that is broken, and nothing of those that hold; answers with how many there are. */
const report = (project: Project, results: Result[], baseline: Baseline | null): number => {
  const left = results.map((result) => ({ ...result, findings: beyond(result.findings, baseline?.[result.tenet.id], isPart(project, result.tenet)) }));
  const broken = left.filter(({ findings }) => findings.length > 0);
  const faults = [...new Set(left.flatMap(({ fault }) => fault ?? []))];
  for (const result of broken) {
    console.log(`${told(result, project)}\n`);
  }
  for (const fault of faults) {
    console.log(`✗ A check could not run\n${indented(fault, 4)}\n`);
  }
  return broken.length + faults.length;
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
  const waiting = tenetsToCheck(project, true);
  const slow = brokenQuick > 0 ? [] : await resultsOf(project, waiting);
  if (slow.length < waiting.length) {
    console.log(`Not run until these hold: ${waiting.map(({ id }) => id).join(', ')}`);
  }
  // A commit is no time to look at how the project is set up.
  const unseen = project.onlyAffected ? [] : [toldNowhere(project, nowhere), toldUnseen(nowhere), toldWaiting(project)];
  for (const says of unseen) {
    if (says !== undefined) {
      console.log(says);
    }
  }
  const broken = brokenQuick + (slow.length > 0 ? report(project, slow, baseline) : 0);
  const took = `${((performance.now() - start) / 1000).toFixed(1)}s`;
  const all = quick.length + slow.length;
  console.log(broken > 0 ? `${broken} of ${all} checked tenets ${broken === 1 ? 'is' : 'are'} broken (${took})` : `All ${all} checked tenets hold (${took})`);
  return broken === 0;
};

/** What is wrong with a commit's message, as text to show, and whether it stops the commit. No review sees the message, so what is only doubted is said here. */
export const messageProblems = async (project: Project, message: string): Promise<{ says: string; stops: boolean }[]> => {
  const repo = { ...project.repo, files: ['COMMIT_MSG'], modules: [], read: (file: string) => (file === 'COMMIT_MSG' ? message : null) };
  const results = project.tenets.map(async (tenet) => {
    const asked = checksOf(tenet).filter(({ onCommit }) => onCommit === true);
    const found = await Promise.all(asked.map(async (one) => ({ stops: !isUnsure(tenet, one, project.config), findings: await one.finds(repo) })));
    return found.flatMap(({ stops, findings }) =>
      findings.length > 0 ? [{ stops, says: told({ tenet, findings: findings.map(({ says }) => ({ says })) }, project, stops ? '✗' : DOUBTED) }] : [],
    );
  });
  const found = await Promise.all(results);
  return found.flat();
};

/** What the checks for a review find in the change, as text to show. One that could not run says so, and leaves the rest of the review as it is. */
export const reviewProblems = async (project: Project): Promise<string[]> => {
  const asked = project.tenets.flatMap((tenet) => checksOf(tenet).flatMap((one) => (one.onReview === true ? [{ tenet, one }] : [])));
  const all = asked.map(async ({ tenet, one }) => {
    try {
      const findings = withoutIgnored({ ...project, onlyAffected: true }, tenet, await one.finds(project.repo), [one]);
      return findings.length > 0 ? [told({ tenet, findings }, project, isUnsure(tenet, one, project.config) ? DOUBTED : '✗')] : [];
    } catch (error) {
      return [`✗ ${tenet.id} could not be checked\n${indented(error instanceof Error ? error.message : String(error), 4)}`];
    }
  });
  const found = await Promise.all(all);
  return found.flat();
};

/** What a check found and cannot be sure of. */
export interface Doubt {
  tenet: Tenet;
  findings: Finding[];
}

/** Whether a finding is in the change that is reviewed. What names no file is about all of it, and what is about a whole project also when the change puts its tenet in question. */
const isInChange = ({ changed }: Project, { file, line, isWide = false }: Finding, isAsked: boolean): boolean =>
  changed === undefined ||
  file === undefined ||
  (isWide && isAsked) ||
  changed.spans.some((span) => span.file === file && (isWide || line === undefined || (line >= span.from && line <= span.to)));

/** What the quick or the slow checks that cannot be sure find in the change, or everywhere when none is reviewed. `questioned` are the tenets the change puts in question. One that could not run says so. */
export const doubtsIn = async (project: Project, isSlow: boolean, questioned: Tenet[] = []): Promise<Doubt[]> => {
  const asked = project.tenets.flatMap((tenet) => {
    const checks = checksOf(tenet).filter(
      (one) => isUnsure(tenet, one, project.config) && one.onCommit !== true && one.onReview !== true && (one.slow ?? false) === isSlow,
    );
    return checks.length > 0 ? [{ tenet, checks }] : [];
  });
  const results = await Promise.all(asked.map(async ({ tenet, checks }) => resultOf(project, tenet, checks)));
  return results.flatMap(({ tenet, findings, fault }) => {
    const isAsked = questioned.some(({ id }) => id === tenet.id);
    const here = fault === undefined ? findings.filter((finding) => isInChange(project, finding, isAsked)) : [{ says: `could not be checked: ${fault}` }];
    return here.length > 0 ? [{ tenet, findings: here }] : [];
  });
};

/** Where to look, for what a check cannot be sure of. */
export const toldDoubt = ({ tenet, findings }: Doubt, project: Project): string => told({ tenet, findings }, project, DOUBTED);

/** Writes down what the project breaks today, or lowers what is written; answers with how many breaks that lets past. */
export const takeBaseline = async (project: Project, asked: string[]): Promise<number> => {
  const { root } = project.repo;
  const results = [...(await resultsOf(project, tenetsToCheck(project, false))), ...(await resultsOf(project, tenetsToCheck(project, true)))];
  const fault = results.find((result) => result.fault !== undefined)?.fault;
  if (fault !== undefined) {
    throw new Error(`Nothing is written, since a check could not run:\n${fault}`);
  }
  const before = readBaseline(root);
  // A tenet that stops nobody now was not looked at, and may stop someone again.
  const looked = new Set(results.map(({ tenet }) => tenet.id));
  const kept = Object.entries(before ?? {}).filter(([id]) => !looked.has(id) && project.tenets.some((tenet) => tenet.id === id));
  const found = nextBaseline(before, Object.fromEntries(results.map(({ tenet, findings }) => [tenet.id, findings])), asked);
  const next = { ...found, ...Object.fromEntries(kept) };
  writeBaseline(root, next);
  return Object.values(next)
    .flatMap((files) => Object.values(files))
    .reduce((sum, count) => sum + count, 0);
};
