import { fileIn } from '../engine/paths';
import { isCode, isModule } from '../engine/repo';
import { lineAt, withoutComments, withoutPlace } from '../engine/source';
import type { Check, Repo, Where } from '../engine/types';

export interface Requirement {
  /** What shows that a project needs it, and where to look: everywhere when not said. */
  when: { pattern: RegExp; files?: Where };
  /** What has to be somewhere in the project then, and where to look for it. */
  needs: { pattern: RegExp; files?: Where };
  /** What is wrong when it is nowhere. */
  says: string;
}

/** Code and settings: what a document says, a lockfile lists or Tenets wrote down is not what the project does. */
const isSource = (file: string): boolean =>
  /\.(?:[cm]?[jt]sx?|css|html|jsonc?|ya?ml|toml)$/.test(file) &&
  !/(?:^|\/)(?:package-lock|npm-shrinkwrap|pnpm-lock)\./.test(file) &&
  !/^tenets\.(?:config|baseline)\./.test(file);

/** A test that speaks of it does not do it. */
const sourcesIn = (repo: Repo, files: Where = ['.']): string[] => {
  const isMatch = fileIn(repo.where(files));
  return repo.files.filter((file) => isMatch(file) && isSource(file) && !repo.isIgnored(file) && (!isCode(file) || isModule(file)));
};

const textOf = (repo: Repo, file: string): string => {
  const text = repo.read(file) ?? '';
  return isCode(file) ? withoutComments(text) : text;
};

/**
 * A project that does one thing has another somewhere too, such as a server and what stops it. Named where the need first shows.
 * What is nowhere in the code may be in front of it, or not be needed here, so a reviewer judges what it finds.
 */
export const requires = ({ when, needs, says }: Requirement): Check => ({
  severity: 'warn',
  ...(when.files && { files: when.files }),
  finds: (repo) => {
    const [shows, has] = [withoutPlace(when.pattern), withoutPlace(needs.pattern)];
    const own = new Set(repo.modules);
    const first = sourcesIn(repo, when.files).find((file) => (!isCode(file) || own.has(file)) && shows.test(textOf(repo, file)));
    if (first === undefined || sourcesIn(repo, needs.files).some((file) => has.test(textOf(repo, file)))) {
      return [];
    }
    const text = textOf(repo, first);
    return [{ file: first, line: lineAt(text, text.search(shows)), says, isWide: true }];
  },
});
