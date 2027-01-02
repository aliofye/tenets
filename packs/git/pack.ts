import type { Pack, Tenet } from '../../engine/types';
import { changelogMissing, changelogsIn, releaseUntold } from './changelog';
import { ciMissing } from './ci';
import { messageCheck, TYPES } from './commitMessage';
import type { CommitOptions } from './commitMessage';
import { imperativeMood } from './imperative';

export interface GitOptions extends CommitOptions {
  /** Whether the project keeps a changelog. `tenets new` turns it on. When not said, only one with the `library` pack is held to it. */
  changelog?: boolean;
}

const conventionalCommits = ({ types, letters }: Required<CommitOptions>): Tenet => ({
  id: 'git/conventional-commits',
  says: `A commit follows Conventional Commits: \`<type>(<optional scope>): <description>\`, in at most ${letters} characters`,
  why: 'You can then tell what a commit is from a list, and find the one you look for',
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

const changelog: Tenet = {
  id: 'git/changelog',
  says: 'A changelog says what changed for whoever uses the project, and what to do about it',
  why: 'A list of commits says what you did, and not what it means for them',
  how: 'Add to `Unreleased` in CHANGELOG.md with the change itself, and name it after the version when you release. Open with a line on what the version is about, and put what breaks first. Say what is different for the person, why it matters and what to do, not what you committed. Commits that belong together are one entry, and what was added and then fixed since the last release is only added. `bunx tenets changelog` prints a section for the release notes',
  sign: 'an entry reads like the subject of a commit, or what was added and fixed since the last release is there twice',
  source: { name: 'Keep a Changelog', url: 'https://keepachangelog.com/en/1.1.0/' },
  check: [changelogMissing(), releaseUntold()],
  review: { files: (repo) => [...repo.modules, ...changelogsIn(repo.files)] },
  example: { 'package.json': '{ "name": "orders",\n  "version": "1.2.0" ✗\n}\n', 'CHANGELOG.md': '## 1.1.0\n\n- Orders can be sent back.\n' },
};

/** A package that people install needs one, whether the project said so or not. */
const changelogTenets = (isKept?: boolean): Tenet[] => {
  if (isKept === undefined) {
    return [{ ...changelog, withPack: 'library' }];
  }
  return isKept ? [changelog] : [];
};

export const git = ({ types = TYPES, letters = 72, changelog: isKept }: GitOptions = {}): Pack => ({
  name: 'git',
  about: 'Conventional Commits, and hooks that run the checks (always included)',
  directory: import.meta.dirname,
  tenets: [conventionalCommits({ types, letters }), ...others, ...changelogTenets(isKept)],
});
