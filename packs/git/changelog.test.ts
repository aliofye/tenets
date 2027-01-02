import { afterAll, describe, expect, it } from 'bun:test';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { projectOf } from '../../engine/project';
import { diskOf, madeUp } from '../../engine/repo';
import type { Files, Pack } from '../../engine/types';
import { library } from '../library/pack';
import { changelogMissing, notesOf, releaseUntold, versionNow } from './changelog';
import { git as gitPack } from './pack';

const home = mkdtempSync(join(tmpdir(), 'tenets-changelog-'));
afterAll(() => {
  rmSync(home, { recursive: true, force: true });
});

const ME = ['-c', 'user.name=t', '-c', 'user.email=t@example.com', '-c', 'core.hooksPath=/dev/null', '-c', 'commit.gpgsign=false', '-c', 'tag.gpgsign=false'];
/** A project in git, whose every `save` is a commit. */
const inGit = (files: Files) => {
  const root = mkdtempSync(join(home, 'one-'));
  const git = (...args: string[]) => execFileSync('git', [...ME, ...args], { cwd: root, encoding: 'utf8', stdio: 'pipe' });
  const write = (more: Files) => {
    for (const [file, text] of Object.entries(more)) {
      mkdirSync(dirname(join(root, file)), { recursive: true });
      writeFileSync(join(root, file), text);
    }
  };
  const save = (more: Files) => {
    write(more);
    git('add', '-A');
    git('commit', '-qm', 'chore: save');
  };
  git('init', '-q');
  save(files);
  const repo = () => projectOf(diskOf(root), { packs: [] }).repo;
  return { git, folder: (name: string) => join(root, name), write, save, repo, untold: async () => releaseUntold().finds(repo()) };
};
const missing = async (files: Files) => {
  const found = await changelogMissing().finds(projectOf(madeUp(files), { packs: [] }).repo);
  return found.map(({ says }) => says);
};

const APP = '{ "name": "shop", "private": true }\n';
const NONE = expect.stringContaining('there is no CHANGELOG.md beside it') as string;

describe('a project', () => {
  it('that keeps a changelog has one, also when it never releases', async () => {
    expect(await missing({ 'package.json': APP })).toEqual([NONE]);
    expect(await missing({ 'package.json': APP, 'CHANGELOG.md': '# Changelog\n\n## Unreleased\n' })).toEqual([]);
  });

  it('is asked for one when it says so, or is a library that does not say', () => {
    const idsOf = (packs: Pack[]) => projectOf(madeUp({ 'package.json': APP }), { packs }, [gitPack()]).tenets.map(({ id }) => id);
    expect(idsOf([])).not.toContain('git/changelog');
    expect(idsOf([gitPack({ changelog: true })])).toContain('git/changelog');
    expect(idsOf([library()])).toContain('git/changelog');
    expect(idsOf([library(), gitPack({ changelog: false })])).not.toContain('git/changelog');
  });

  it('that is private is asked for no section, whatever version its package.json was given', async () => {
    expect(await missing({ 'package.json': '{ "private": true, "version": "1.0.0" }', 'CHANGELOG.md': '## Unreleased\n' })).toEqual([]);
  });

  it('that people install tells of the version in its package.json', async () => {
    const files = { 'package.json': '{ "version": "1.2.0" }', 'CHANGELOG.md': 'New since 1.2.0.\n\n## 1.1.0\n\n- Lists.\n' };
    expect(await missing(files)).toEqual([expect.stringContaining('no section for 1.2.0')]);
    expect(await missing({ ...files, 'CHANGELOG.md': '## 1.2.0\n\n- Lists.\n' })).toEqual([]);
  });

  it.each<[string, Files]>([
    ['by Changesets', { '.changeset/config.json': '{}' }],
    ['at the host', { 'CHANGELOG.md': 'See https://example.com/shop/releases\n' }],
    ['for each package', { 'packages/web/CHANGELOG.md': '## 1.2.0\n\n- Lists.\n' }],
    ['in a file for each version', { 'changelogs/1.2.0.md': '- Lists.\n' }],
  ])('may have it kept %s', async (_where, files) => {
    expect(await missing({ 'package.json': '{ "version": "1.2.0" }', ...files })).toEqual([]);
  });
});

it('of a project in a folder of a repo may be at the top of it', async () => {
  const { git, repo, folder } = inGit({ 'CHANGELOG.md': '## 1.2.3\n\n- Lists.\n', 'app/package.json': '{ "version": "1.2.3" }' });
  git('tag', 'v1.2.3');
  const app = projectOf(diskOf(folder('app')), { packs: [] }).repo;
  expect([await changelogMissing().finds(app), await releaseUntold().finds(app)]).toEqual([[], []]);
  expect([notesOf(app, '1.2.3'), notesOf(repo(), '1.2.3')]).toEqual(['- Lists.', '- Lists.']);
});

describe('a private app whose versions are only tags', () => {
  const START = { 'package.json': APP, 'CHANGELOG.md': '# Changelog\n\n## Unreleased\n\n- Lists.\n' };

  it('is stopped before a tag goes out that its changelog says nothing of', async () => {
    const { git, write, save, untold } = inGit(START);
    expect(await untold()).toEqual([]);
    git('tag', 'v1.2.3');
    expect(await untold()).toEqual([expect.objectContaining({ says: expect.stringContaining('tagged as 1.2.3') as string })]);
    // On disk is not in the release.
    const told = { 'CHANGELOG.md': '# Changelog\n\n## 1.2.3\n\n- Lists.\n' };
    write(told);
    expect(await untold()).toHaveLength(1);
    save(told);
    git('tag', '-f', 'v1.2.3');
    expect(await untold()).toEqual([]);
  });

  it('is asked nothing of an older tag, a trial, a deploy, or one package', async () => {
    const { git, save, untold } = inGit(START);
    git('tag', 'v1.0.0');
    save({ 'one.ts': 'export const one = 1;\n' });
    for (const tag of ['v1.3.0-beta.1', 'staging-42', 'web@1.2.3']) {
      git('tag', tag);
    }
    expect(await untold()).toEqual([]);
  });

  it('has the notes of the version its commit is tagged as', () => {
    const { git, repo } = inGit({ 'package.json': APP, 'CHANGELOG.md': '## 1.2.3\n\n- Lists.\n' });
    expect(versionNow(repo())).toBeUndefined();
    git('tag', 'v1.2.3');
    expect(versionNow(repo())).toBe('1.2.3');
    expect(notesOf(repo(), '1.2.3')).toBe('- Lists.');
  });
});
