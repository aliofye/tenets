import { spawnSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import type { Check, Repo } from '../../engine/types';
import { leadsToReleases, sectionOf } from './changelogText';

type Disk = Pick<Repo, 'files' | 'read'>;

const CHANGELOG = /(?:^|\/)(?:CHANGELOG|HISTORY|CHANGES)(?:\.(?:md|mdx|markdown|txt|rst))?$/i;
/** A folder with a file for each version. */
const IN_PARTS = /(?:^|\/)changelogs?\/(?:.*\/)?[^/]+\.mdx?$/i;
const VERSION = /^v?(?<version>\d+\.\d+\.\d+)$/;

/** The one at the top first, and then those of the packages. */
export const changelogsIn = (files: string[]): string[] =>
  files.filter((file) => CHANGELOG.test(file) || IN_PARTS.test(file)).toSorted((one, other) => one.split('/').length - other.split('/').length);

const git = (root: string, ...args: string[]): string => {
  const { status, stdout } = spawnSync('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 2 ** 28 });
  return status === 0 ? stdout : '';
};

/** The way up to the top of its repo, such as `../`, for a project in a folder of one. */
const wayUp = (root: string): string => git(root, 'rev-parse', '--show-cdup').trim();

/** The project as it is in its last commit, which is what a tag there releases, with the changelog at the top of its repo. */
const committed = (root: string): Disk => {
  const up = wayUp(root);
  const above = up === '' ? [] : git(root, 'ls-tree', '-z', '--name-only', 'HEAD', up).split('\0');
  const own = git(root, 'ls-tree', '-r', '-z', '--name-only', 'HEAD').split('\0');
  return { files: [...own, ...above], read: (file) => git(root, 'show', `HEAD:${file.startsWith('../') ? '' : './'}${file}`) };
};

/** The project as it is on disk, with the changelog at the top of its repo. */
const onDisk = ({ root, files, read }: Pick<Repo, 'root' | 'files' | 'read'>): Disk => {
  const up = wayUp(root);
  const above = up === '' ? [] : readdirSync(join(root, up)).map((file) => `${up}${file}`);
  return { files: [...files, ...above.filter((file) => CHANGELOG.test(file))], read };
};

/** The versions the last commit is tagged as. A tag for a trial, a deploy or one package of many is none. */
const tagged = (root: string): string[] =>
  git(root, 'tag', '--points-at', 'HEAD')
    .split('\n')
    .flatMap((tag) => VERSION.exec(tag)?.groups?.version ?? []);

/** The version in package.json, where that is what people install. A private package has one that nobody raises. */
const published = (read: Repo['read']): string | undefined => {
  const text = read('package.json') ?? '';
  const version = /"version"\s*:\s*"(?<version>[^"]+)"/.exec(text)?.groups?.version ?? '';
  return VERSION.test(version) && version !== '0.0.0' && !/"private"\s*:\s*true/.test(text) ? version : undefined;
};

/** What the changelogs say of a version: under its heading, or in the file by its name. */
const toldIn = ({ files, read }: Disk, version: string): string | undefined => {
  const all = changelogsIn(files).map((file) => ({ file, text: read(file) ?? '' }));
  const own = all.find(({ file }) => file.endsWith(`/${version}.md`) || file.endsWith(`/v${version}.md`))?.text.trim();
  return own === undefined || own === '' ? all.map(({ text }) => sectionOf(text, version)).find((section) => section !== undefined) : own;
};

/** What the changelogs of the project on disk say of a version. */
export const notesOf = (repo: Pick<Repo, 'root' | 'files' | 'read'>, version: string): string | undefined => toldIn(onDisk(repo), version);

/** The version a release is made of now: the one its commit is tagged as, or the one in package.json. */
export const versionNow = ({ root, read }: Pick<Repo, 'root' | 'read'>): string | undefined => tagged(root)[0] ?? published(read);

/** Changesets writes the changelog as it releases, from what is in its folder. Another is kept at the host. */
const isKeptElsewhere = ({ files, read }: Disk): boolean =>
  files.some((file) => file.startsWith('.changeset/')) || changelogsIn(files).some((file) => leadsToReleases(read(file) ?? ''));

/** A project without a changelog, or whose changelog says nothing of the version in package.json. */
export const changelogMissing = (): Check => ({
  finds: (repo) => {
    const disk = onDisk(repo);
    if (isKeptElsewhere(disk)) {
      return [];
    }
    if (changelogsIn(disk.files).length === 0) {
      return [
        {
          file: 'package.json',
          line: 1,
          says: 'there is no CHANGELOG.md beside it. Start one with `## Unreleased`. A project that keeps none says `git({ changelog: false })` under `packs` in tenets.config.ts',
          isWide: true,
        },
      ];
    }
    const version = published(repo.read);
    if (version === undefined || toldIn(disk, version) !== undefined) {
      return [];
    }
    const line = (repo.read('package.json') ?? '').split('\n').findIndex((one) => one.includes('"version"')) + 1;
    return [{ file: 'package.json', line, says: `the changelog has no section for ${version}. If nobody installs this package, it is \`"private": true\`` }];
  },
});

/** A tag for a version the changelog says nothing of, in the commit that it releases. It is there from the release on, so a push and CI look, and no commit does. */
export const releaseUntold = (): Check => ({
  slow: true,
  finds: ({ root }) => {
    const versions = tagged(root);
    const last = committed(root);
    if (versions.length === 0 || isKeptElsewhere(last)) {
      return [];
    }
    return versions
      .filter((version) => toldIn(last, version) === undefined)
      .map((version) => ({
        says: `this commit is tagged as ${version}, and its changelog has no section for it. Write one, commit it, and move the tag there`,
        isWide: true,
      }));
  },
});
