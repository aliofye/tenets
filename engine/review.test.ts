import { afterAll, expect, it, setDefaultTimeout } from 'bun:test';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { projectOf } from './project';
import { diskOf, madeUp } from './repo';
import { allToReview, briefOf, markReviewed, openReview, questionsFor, withDoubts } from './review';
import type { Tenet } from './types';

// Real git, which a busy computer keeps waiting.
setDefaultTimeout(30_000);

const check = { finds: () => [] };
const tenets: Tenet[] = [
  { id: 'own/checked', says: 'Checked', why: 'x', check },
  { id: 'own/any', says: 'Any code', why: 'x' },
  { id: 'own/part', says: 'In part', why: 'x', check, review: { changes: /retry/ } },
  { id: 'own/page', says: 'Pages in {web}/', why: 'x', review: { files: ['{web}'] } },
];
const config = { packs: [{ name: 'app', about: '', folders: { web: 'site' } }], tenets };
const asked = (project: ReturnType<typeof projectOf>, lines: Record<string, string[]>) =>
  questionsFor(project, lines).map(({ tenet, files }) => [tenet.id, ...files]);

it('asks only about the tenets a change puts in question, and that no check sees all of', () => {
  const project = projectOf(madeUp({ 'src/a.ts': '', 'site/b.css': '', 'README.md': '' }), config);
  expect(asked(project, { 'src/a.ts': ['const a = 1;'] })).toEqual([['own/any', 'src/a.ts']]);
  expect(asked(project, { 'src/a.ts': ['retry()'], 'site/b.css': [''] })).toEqual([
    ['own/any', 'src/a.ts'],
    ['own/part', 'src/a.ts'],
    ['own/page', 'site/b.css'],
  ]);
  expect(asked(project, { 'README.md': ['retry'] })).toEqual([]);
  expect(allToReview(project).split('\n')).toHaveLength(3);
});

it('asks about a module that is gone, and not where the project let the tenet go', () => {
  const project = projectOf(madeUp({ 'src/a.ts': '', 'src/b.ts': '' }), { ...config, rules: { 'own/any': { ignores: { 'src/b.ts': 'old' } } } });
  expect(asked(project, { 'src/a.ts': [''], 'src/b.ts': [''], 'src/gone.ts': ['export const a = 1;'] })).toEqual([['own/any', 'src/a.ts', 'src/gone.ts']]);
});

it('finds every file, also with a pattern that keeps its place', () => {
  const sticky: Tenet = { id: 'own/sticky', says: 'x', why: 'x', review: { changes: /retry/g } };
  const project = projectOf(madeUp({ 'a.ts': '', 'b.ts': '', 'c.ts': '' }), { packs: [], tenets: [sticky] });
  expect(asked(project, { 'a.ts': ['retry'], 'b.ts': ['retry'], 'c.ts': ['retry'] })).toEqual([['own/sticky', 'a.ts', 'b.ts', 'c.ts']]);
});

it('asks about a file that is gone, and where what finds files finds none', () => {
  const found = (finds: string[]): Tenet => ({ id: 'own/api', says: 'x', why: 'x', review: { files: () => finds, changes: /get/ } });
  const ask = (finds: string[]) =>
    asked(projectOf(madeUp({ 'a.ts': '', 'b.ts': '' }), { packs: [], tenets: [found(finds)] }), { 'a.ts': ['get'], 'b.ts': ['get'], 'gone.ts': ['get'] });
  expect(ask(['a.ts'])).toEqual([['own/api', 'a.ts', 'gone.ts']]);
  expect(ask([])).toEqual([['own/api', 'a.ts', 'b.ts', 'gone.ts']]);
});

it('tells the agent what to read, for what, and how to finish', () => {
  const project = projectOf(madeUp({ 'site/a.ts': '' }), config);
  const text = briefOf(project, 'abcdef0123456789', questionsFor(project, { 'site/a.ts': [''] }));
  for (const part of ['REVIEW YOUR CHANGE', 'git diff abcdef012345', 'tenets review --done', '**Pages in site/.**', '[own/page]', 'Look at: site/a.ts']) {
    expect(text).toContain(part);
  }
});

it('has the reviewer judge what a check found and cannot be sure of, under its tenet', () => {
  const project = projectOf(madeUp({ 'site/a.ts': '' }), config);
  const doubt = (id: string, file?: string) => ({
    tenet: project.tenets.find((one) => one.id === id)!,
    findings: [{ ...(file !== undefined && { file, line: 3 }), says: `${id} says` }],
  });
  const questions = withDoubts(questionsFor(project, { 'site/a.ts': [''] }), [doubt('own/page', 'site/a.ts'), doubt('own/checked')]);
  const text = briefOf(project, 'abcdef0123456789', questions);
  expect(questions.map(({ tenet }) => tenet.id)).toEqual(['own/any', 'own/page', 'own/checked']);
  expect(text).toContain('[own/page]\n  Look at: site/a.ts\n  A check found these, which may be fine:\n    site/a.ts:3  own/page says');
  expect(text).toContain('[own/checked]\n  A check found these, which may be fine:\n      own/checked says');
  expect(allToReview(project, [doubt('own/checked', 'site/a.ts')])).toContain('site/a.ts:3  own/checked says');
});

const root = realpathSync(mkdtempSync(join(tmpdir(), 'tenets-review-')));
afterAll(() => {
  rmSync(root, { recursive: true, force: true });
});

it('asks no more about a file that was reviewed, until it changes again', () => {
  const git = (...args: string[]) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', ...args], { cwd: root, stdio: 'pipe' });
  const write = (file: string, text: string) => {
    writeFileSync(join(root, file), text);
  };
  const open = () => openReview(projectOf(diskOf(root), config))?.questions.flatMap(({ files }) => files);
  git('init', '-q');
  write('.gitignore', 'node_modules\n');
  git('add', '.');
  git('commit', '-qm', 'one');
  write('a.ts', 'a');
  write('b.ts', 'b');
  expect(open()).toEqual(['a.ts', 'b.ts']);
  expect(markReviewed(projectOf(diskOf(root), config))).toBe(2);
  expect(open()).toEqual([]);
  // The skills Tenets links are such links, and are listed as files.
  symlinkSync('node_modules', join(root, 'skills'));
  git('add', '.');
  git('commit', '-qm', 'two');
  expect(open()).toEqual([]);
  // On the main branch itself a commit takes the change out of sight, unless the one before it is named.
  write('b.ts', 'committed');
  git('commit', '-qam', 'three');
  expect(open()).toEqual([]);
  expect(openReview(projectOf(diskOf(root), config), 'HEAD~1')?.questions.flatMap(({ files }) => files)).toEqual(['b.ts']);
  expect(openReview(projectOf(diskOf(root), config), 'no-such-commit')).toBeNull();
  write('b.ts', 'other');
  expect(open()).toEqual(['b.ts']);
  write('node_modules/.tenets/reviewed.json', '{ broken');
  expect(open()).toEqual(['b.ts']);
});
