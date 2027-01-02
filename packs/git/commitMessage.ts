import type { Check } from '../../engine/types';

export interface CommitOptions {
  /** The kinds of change a subject may start with. */
  types?: string[];
  /** The most letters a subject may have. */
  letters?: number;
}

export const TYPES = ['feat', 'fix', 'docs', 'chore', 'refactor', 'test', 'perf', 'build', 'ci', 'style', 'revert'];
/** Subjects git writes itself, which pass as they are. */
const GIT_OWN = ['Merge ', 'Revert ', 'Reapply ', 'fixup! ', 'squash! ', 'amend! '];

/** What is wrong with a subject, or nothing. */
export const subjectProblem = (subject: string, { types = TYPES, letters = 72 }: CommitOptions = {}): string | undefined => {
  if (GIT_OWN.some((start) => subject.startsWith(start))) {
    return undefined;
  }
  const format = new RegExp(`^(${types.join('|')})(\\([^()\\s][^()]*\\))?!?: \\S`);
  if (!format.test(subject)) {
    return `"${subject}" needs a type (${types.join(', ')}), a colon, a space and a description`;
  }
  return subject.length > letters ? `"${subject}" is ${subject.length} letters, over ${letters}` : undefined;
};

/** Looks at the subject of a commit: the first line that is no comment of git's and has something on it. */
export const messageCheck = (options: CommitOptions): Check => ({
  onCommit: true,
  finds: ({ read }) => {
    const all = (read('COMMIT_MSG') ?? '').split('\n');
    const index = all.findIndex((line) => !line.startsWith('#') && /\S/.test(line));
    const says = subjectProblem(all[index] ?? '', options);
    return says === undefined ? [] : [{ file: 'COMMIT_MSG', line: index + 1, says }];
  },
});
