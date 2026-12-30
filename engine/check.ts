import { type Baseline, beyond, nextBaseline, readBaseline, writeBaseline } from './baseline';
import { fileIn } from './places';
import type { Check, Finding, Project, Tenet } from './types';

/** What came of checking one tenet. A `fault` is a check that couldn't run, which says nothing of the code. */
type Result = { tenet: Tenet; findings: Finding[]; fault?: string };

export const checksOf = ({ check = [] }: Tenet): Check[] => [check].flat();

/** Without the places the project let past, and with those that no longer need it. */
const withoutExcepted = ({ config, repo }: Project, { id }: Tenet, findings: Finding[]): Finding[] => {
  const except = config.except?.[id];
  if (except === undefined || typeof except === 'string') return findings;
  const excused = Object.keys(except).map((place) => ({ place, isIn: fileIn(repo.where([place])) }));
  const unused = excused.filter(({ isIn }) => !findings.some(({ file }) => file !== undefined && isIn(file)));
  return [
    ...findings.filter(({ file }) => file === undefined || !excused.some(({ isIn }) => isIn(file))),
    ...unused.map(({ place }) => ({ file: place, says: 'needs no exception any more: take it out of `except` in tenets.config.ts' })),
  ];
};

const resultOf = async (project: Project, tenet: Tenet): Promise<Result> => {
  try {
    const found = await Promise.all(checksOf(tenet).map(async ({ finds, onCommit }) => (onCommit ? [] : finds(project.repo))));
    const places = new Map(found.flat().map((finding) => [JSON.stringify(finding), finding]));
    const inOrder = [...places.values()].toSorted((one, two) => (one.file ?? '').localeCompare(two.file ?? '') || (one.line ?? 0) - (two.line ?? 0));
    return { tenet, findings: withoutExcepted(project, tenet, inOrder) };
  } catch (error) {
    return { tenet, findings: [], fault: error instanceof Error ? error.message : String(error) };
  }
};

/** Every tenet with a check, the quick ones or the slow. A tenet with quick and slow ones waits for the slow. */
const resultsOf = (project: Project, isSlow: boolean): Promise<Result[]> =>
  Promise.all(
    project.tenets
      .filter((tenet) => checksOf(tenet).some(({ onCommit }) => !onCommit) && checksOf(tenet).some(({ slow = false }) => slow) === isSlow)
      .map((tenet) => resultOf(project, tenet)),
  );

const placeOf = ({ file, line }: Finding): string => (file === undefined ? '' : `${file}${line === undefined ? '' : `:${line}`}  `);
const indented = (text: string, by: number): string => text.replace(/^/gm, ' '.repeat(by));

/** A broken tenet as text: what it holds, why, how to keep it, and where it is broken. */
const told = ({ tenet: { id, says, why, how }, findings }: Result, { fill }: Project, isAdvice: boolean): string => {
  const about = [`${isAdvice ? 'Advice' : '✗'} ${id}: ${fill(says)}`, indented(`Why: ${fill(why)}`, 2), ...(how ? [indented(`How: ${fill(how)}`, 2)] : [])];
  return [...about, '', ...findings.map((finding) => indented(`${placeOf(finding)}${finding.says}`, 4))].join('\n');
};

/** Prints a line for each pack, then each tenet that is broken; answers with how many of them fail the check. */
const report = (project: Project, results: Result[], baseline: Baseline | null): number => {
  const isAdvice = ({ id, advice }: Tenet) => advice === true || (project.config.advice ?? []).includes(id);
  const left = results.map((result) => ({ ...result, findings: beyond(result.findings, baseline?.[result.tenet.id]) }));
  const broken = left.filter(({ findings }) => findings.length > 0);
  const failed = broken.filter(({ tenet }) => !isAdvice(tenet));
  const faults = [...new Set(left.flatMap(({ fault }) => fault ?? []))];
  const packOf = ({ tenet }: Result) => tenet.id.split('/')[0] ?? '';
  for (const pack of new Set(left.map(packOf))) {
    const own = (list: Result[]) => list.filter((result) => packOf(result) === pack).length;
    const wrong = own(failed) + left.filter((result) => packOf(result) === pack && result.fault !== undefined).length;
    console.log(`${wrong > 0 ? '✗' : '✓'} ${pack.padEnd(16)} ${wrong > 0 ? `${wrong} of ${own(left)} broken` : `${own(left)} checked`}`);
  }
  for (const result of broken) console.log(`\n${told(result, project, isAdvice(result.tenet))}`);
  for (const fault of faults) console.log(`\n✗ A check could not run\n${indented(fault, 4)}`);
  if (broken.length > 0 || faults.length > 0) console.log('');
  return failed.length + faults.length;
};

/** Checks what the project holds to, only what is quick if asked, and answers whether all of it holds. The slow checks wait for the rest: tests can time out on a busy computer. */
export const check = async (project: Project, quickOnly: boolean): Promise<boolean> => {
  const start = performance.now();
  const baseline = readBaseline(project.repo.root);
  const quick = await resultsOf(project, false);
  const brokenQuick = report(project, quick, baseline);
  const slow = quickOnly ? [] : await resultsOf(project, true);
  const broken = brokenQuick + (slow.length > 0 ? report(project, slow, baseline) : 0);
  const took = `${((performance.now() - start) / 1000).toFixed(1)}s`;
  const all = quick.length + slow.length;
  console.log(broken > 0 ? `\n${broken} of ${all} tenets ${broken === 1 ? 'is' : 'are'} broken (${took})` : `\nAll ${all} tenets hold (${took})`);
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

/** Writes down what the project breaks today, or lowers what is written; answers with how many breaks that lets past. */
export const takeBaseline = async (project: Project, asked: string[]): Promise<number> => {
  const { root } = project.repo;
  const results = [...(await resultsOf(project, false)), ...(await resultsOf(project, true))];
  const fault = results.find((result) => result.fault !== undefined)?.fault;
  if (fault !== undefined) throw new Error(`Nothing is written, since a check could not run:\n${fault}`);
  const next = nextBaseline(readBaseline(root), Object.fromEntries(results.map(({ tenet, findings }) => [tenet.id, findings])), asked);
  writeBaseline(root, next);
  return Object.values(next)
    .flatMap((files) => Object.values(files))
    .reduce((sum, count) => sum + count, 0);
};
