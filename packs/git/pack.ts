import type { Pack } from '../../engine/types';
import { type CommitOptions, messageCheck, TYPES } from './commitMessage';

export const git = ({ types = TYPES, letters = 72 }: CommitOptions = {}): Pack => ({
  name: 'git',
  about: 'Commit messages in one format, and hooks that run the checks (always included)',
  directory: import.meta.dirname,
  tenets: [
    {
      id: 'git/commit-format',
      says: `A commit's subject is \`<type>(<optional scope>): <what changed>\`, in at most ${letters} letters`,
      why: 'You can then tell what a commit is from a list, and make a changelog of them',
      how: `The type is \`feat\` for something new a user can see or do, \`fix\` for something that was wrong for a user and now works, or one of ${types
        .filter((type) => type !== 'feat' && type !== 'fix')
        .map((type) => `\`${type}\``)
        .join(', ')}. A \`!\` before the colon marks a breaking change. For example: \`fix(chat): Answered questions clear at once\``,
      check: messageCheck({ types, letters }),
      example: { COMMIT_MSG: '# A comment of git\nFixed the chat ✗\n\nWhy, in more words.\n' },
    },
    {
      id: 'git/plain-subject',
      says: 'A subject says what changed for the user, in plain words and the present tense, with no full stop',
      why: 'It is read by people who will never see the code',
    },
    {
      id: 'git/one-change-in-a-commit',
      says: 'One change in each commit',
      why: 'It can then be read, undone or moved by itself',
    },
  ],
});
