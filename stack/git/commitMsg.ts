/**
 * Checks a commit subject against the rules in guide.md, for every committer: a person or any agent harness. A
 * changelog can be made from these subjects, so the type has to be right. `.githooks/commit-msg` runs it on the message file.
 */
import { readFileSync } from 'node:fs';

const TYPES = ['feat', 'fix', 'docs', 'chore', 'refactor', 'test', 'perf', 'build', 'ci', 'style'];
const FORMAT = new RegExp(`^(${TYPES.join('|')})(\\([a-z0-9._/-]+\\))?!?: \\S`);
const MAX_LENGTH = 72;
/** Subjects git writes itself, which pass as they are. */
const GIT_OWN = ['Merge ', 'Revert ', 'fixup! ', 'squash! ', 'amend! '];

/** The subject: the first line that is not a git comment and has more than spaces on it. */
const subjectOf = (message: string): string =>
  message
    .split('\n')
    .filter((line) => !line.startsWith('#'))
    .find((line) => /\S/.test(line)) ?? '';

/** What is wrong with the subject, or null when it follows the rules. */
const subjectProblem = (subject: string): string | null => {
  if (GIT_OWN.some((start) => subject.startsWith(start))) return null;
  if (!FORMAT.test(subject)) return 'the subject needs a known type, a colon, a space and a description.';
  const { length } = subject;
  return length > MAX_LENGTH ? `the subject is ${length} characters, over ${MAX_LENGTH}.` : null;
};

/** The lines the hook prints when the subject breaks a rule. */
const explain = (subject: string, problem: string): string =>
  [
    `commit-msg: ${problem}`,
    `  Subject: ${subject}`,
    `  Expected: <type>(<optional scope>): <what changed for the user>, at most ${MAX_LENGTH} characters.`,
    `  Types: ${TYPES.join(', ')}. "bun run guide" says more.`,
  ].join('\n');

/** Checks the message in `file`, and fails when its subject breaks a rule. */
export const checkCommitMsg = (file: string | undefined) => {
  if (!file) throw new Error('commit-msg: give the commit message file');
  const subject = subjectOf(readFileSync(file, 'utf8'));
  const problem = subjectProblem(subject);
  if (problem === null) return;
  console.error(explain(subject, problem));
  process.exitCode = 1;
};
