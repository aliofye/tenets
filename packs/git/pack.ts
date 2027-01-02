import type { Pack, Tenet } from '../../engine/types';
import { ciMissing } from './ci';
import { messageCheck, TYPES } from './commitMessage';
import type { CommitOptions } from './commitMessage';
import { imperativeMood } from './imperative';

const conventionalCommits = ({ types, letters }: Required<CommitOptions>): Tenet => ({
  id: 'git/conventional-commits',
  says: `A commit follows Conventional Commits: \`<type>(<optional scope>): <description>\`, in at most ${letters} characters`,
  why: 'You can then tell what a commit is from a list, and make a changelog of them',
  how: `The type is \`feat\` for a new feature, \`fix\` for a bug fix, or one of ${types
    .filter((type) => type !== 'feat' && type !== 'fix')
    .map((type) => `\`${type}\``)
    .join(', ')}. A \`!\` before the colon marks a breaking change. For example: \`fix(chat): clear answered questions at once\``,
  source: [
    { name: 'Conventional Commits', url: 'https://www.conventionalcommits.org/en/v1.0.0/' },
    { name: 'Beams, How to Write a Git Commit Message', url: 'https://cbea.ms/git-commit/' },
  ],
  check: messageCheck({ types, letters }),
  example: { COMMIT_MSG: '# A comment of git\nFixed the chat ✗\n\nWhy, in more words.\n' },
});

const others: Tenet[] = [
  {
    id: 'git/imperative-mood',
    says: 'A subject is in the imperative mood, with no full stop',
    why: 'It says what the commit does to the code when applied, as the messages git writes itself do',
    how: 'Write "add", not "added" or "adds". Say what changed and why in the body',
    source: { name: 'Git, Submitting Patches', url: 'https://git-scm.com/docs/SubmittingPatches#imperative-mood' },
    check: imperativeMood(),
    example: { COMMIT_MSG: 'fix(chat): cleared the answers ✗\n\nIt adds a test.\n' },
  },
  {
    id: 'git/one-logical-change',
    says: 'A commit holds one logical change',
    why: 'It can then be read, reverted or moved by itself',
    source: { name: 'Git, Submitting Patches', url: 'https://git-scm.com/docs/SubmittingPatches#separate-commits' },
    review: { files: ['.'] },
  },
  {
    id: 'git/continuous-integration',
    says: 'Every push is checked by a machine that has nothing else on it',
    why: 'What passes only on your computer fails on the next, and a hook can be skipped',
    how: 'A workflow that runs `bun install --frozen-lockfile` and `bunx tenets check`. When it goes red, putting it right comes first',
    source: { name: 'Fowler, Continuous Integration', url: 'https://martinfowler.com/articles/continuousIntegration.html' },
    // A project may start before it has anywhere to push to.
    severity: 'warn',
    check: ciMissing(),
    review: { files: ['**/package.json', '.github', '.gitlab-ci.yml'], changes: /\btenets\b|\b(?:test|check)\b/ },
    example: { 'package.json': '{ "name": "orders" } // ✗ and no workflow beside it\n' },
  },
];

export const git = ({ types = TYPES, letters = 72 }: CommitOptions = {}): Pack => ({
  name: 'git',
  about: 'Conventional Commits, and hooks that run the checks (always included)',
  directory: import.meta.dirname,
  tenets: [conventionalCommits({ types, letters }), ...others],
});
