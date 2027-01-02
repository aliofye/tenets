import { afterAll, expect, it, spyOn } from 'bun:test';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { projectOf } from '../engine/project';
import { diskOf } from '../engine/repo';
import { tellAgents, tellClaude } from './agents';
import { addHooks, refreshHooks } from './hooks';
import { addScripts, run } from './install';
import { remove } from './remove';

const home = mkdtempSync(join(tmpdir(), 'tenets-remove-'));
afterAll(() => {
  rmSync(home, { recursive: true, force: true });
});

const PACKAGE = '{ "name": "ours", "scripts": { "own": "tenets check && ours" } }\n';

/** A project with a commit before Tenets came, and all that Tenets puts in one. */
const projectWithTenets = () => {
  const root = mkdtempSync(join(home, 'project-'));
  const git = (...args: string[]) =>
    run(['git', '-c', 'user.name=Tenets', '-c', 'user.email=tenets@example.com', '-c', 'core.hooksPath=/dev/null', ...args], root);
  const write = (file: string, text: string) => {
    mkdirSync(dirname(join(root, file)), { recursive: true });
    writeFileSync(join(root, file), text);
  };
  git('init', '-q');
  write('package.json', PACKAGE);
  write('.gitignore', 'node_modules\nbun.lock\n');
  write('AGENTS.md', '# Ours\n');
  git('add', '-A');
  git('commit', '-qm', 'before');
  write('tenets.config.ts', 'export default {};\n');
  write('node_modules/@aliofye/tenets/skills/review/SKILL.md', 'how\n');
  mkdirSync(join(root, '.agents/skills'), { recursive: true });
  symlinkSync('../../node_modules/@aliofye/tenets/skills/review', join(root, '.agents/skills/review'));
  addScripts(root, []);
  addHooks(root);
  refreshHooks(root);
  tellAgents(projectOf(diskOf(root), { packs: [] }));
  tellClaude(root);
  return { root, git, write, read: (file: string) => readFileSync(join(root, file), 'utf8') };
};

it('leaves a project as it was before Tenets came', () => {
  const { root, git } = projectWithTenets();
  expect(git('status', '--porcelain').split('\n').length).toBeGreaterThan(5);
  git('add', '-A');
  git('commit', '-qm', 'with Tenets');
  remove(root, false);
  git('add', '-A');
  expect(git('diff', '--cached', '--stat', 'HEAD~1')).toBe('');
  expect(git('config', '--local', '--list')).not.toContain('hookspath');
});

it('changes nothing while git does not have the config, unless told to', () => {
  const { root, git, read, write } = projectWithTenets();
  const before = git('status', '--porcelain');
  expect(() => {
    remove(root, false);
  }).toThrow('tenets.config.ts would be gone for good');
  expect(git('status', '--porcelain')).toBe(before);
  write('.githooks/pre-push', read('.githooks/pre-push').replace('tenets check', 'tenets check --quick'));
  remove(root, true);
  expect(git('status', '--porcelain', '--untracked-files=all')).toBe('?? .githooks/pre-push');
});

it('stops first when an install would fail after, or git ignores the config', () => {
  const { root, git, write, read } = projectWithTenets();
  for (const script of ['husky && tenets link', 'npm run guide']) {
    write('package.json', `{ "scripts": { "guide": "tenets guide", "prepare": "${script}" } }\n`);
    git('add', '-A');
    git('commit', '-qm', 'with Tenets');
    expect(() => {
      remove(root, false);
    }).toThrow('take the call to it out of prepare');
  }
  write('package.json', PACKAGE);
  git('rm', '-q', '--cached', 'tenets.config.ts');
  write('.gitignore', 'node_modules\nbun.lock\ntenets.config.ts\n');
  git('add', '-A');
  git('commit', '-qm', 'ignore it');
  expect(() => {
    remove(root, false);
  }).toThrow('tenets.config.ts would be gone for good');
  expect(read('tenets.config.ts')).toContain('export default');
});

it('names the scripts that still call it', () => {
  const { root } = projectWithTenets();
  const log = spyOn(console, 'log').mockImplementation(() => undefined);
  try {
    remove(root, true);
    expect(log.mock.calls.flat().join('\n')).toMatch(/still name it[^]*package\.json:1:/);
  } finally {
    log.mockRestore();
  }
});

it('goes on when an install does without it, and when its file was laid out again', () => {
  const { root, git, write, read } = projectWithTenets();
  write('package.json', '{ "scripts": { "prepare": "echo; tenets link || true" } }\n');
  write('AGENTS.md', read('AGENTS.md').replace('# Ours\n', '# AGENTS.md\n\nGuidance for anyone working in this\nrepo, people and agents alike.\n'));
  remove(root, true);
  expect(git('status', '--porcelain', '--', 'AGENTS.md').trim()).toBe('D AGENTS.md');
});
