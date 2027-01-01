import { afterEach, describe, expect, it, vi } from 'bun:test';
import { check, messageProblems } from './check';
import { projectOf } from './project';
import { madeUp } from './repo';
import type { Config, Tenet, Tool } from './types';

const tenet: Tenet = {
  id: 'own/no-bad',
  says: 'Nothing is bad in {server}/',
  why: 'It spreads',
  how: 'Make it good',
  check: { finds: ({ modules, read }) => modules.filter((file) => read(file)?.includes('bad')).map((file) => ({ file, line: 1, says: 'bad' })) },
};
const FILES = { 'src/one.ts': 'bad', 'src/two.ts': 'bad', 'src/fine.ts': 'good' };

const said = async (config: Partial<Config>, files: Record<string, string> = FILES) => {
  const log = vi.spyOn(console, 'log').mockReturnValue();
  const project = projectOf(madeUp(files), { packs: [{ name: 'app', about: '', folders: { server: 'src' } }], tenets: [tenet], ...config });
  const ok = await check(project);
  return { ok, text: log.mock.calls.flat().join('\n') };
};

afterEach(() => vi.restoreAllMocks());

describe('check', () => {
  it('says what is broken, why, how to keep it, and where, with the paths of the project', async () => {
    const { ok, text } = await said({});
    expect(ok).toBe(false);
    for (const part of ['✗ own/no-bad: Nothing is bad in src/', 'Why: It spreads', 'How: Make it good', 'src/one.ts:1  bad', 'src/two.ts:1  bad'])
      expect(text).toContain(part);
  });

  it('lets past what the project ignores, and says when that is not needed', async () => {
    expect(await said({ rules: { 'own/no-bad': { ignores: { 'src/one.ts': 'old', 'src/two.ts': 'old' } } } })).toMatchObject({ ok: true });
    expect(await said({ rules: { 'own/no-bad': { severity: 'off', reason: 'we like it' } } })).toMatchObject({ ok: true });
    const { ok, text } = await said({ rules: { 'own/no-bad': { ignores: { src: 'old', 'lib/one.ts': 'gone' } } } });
    expect(ok).toBe(false);
    expect(text).toContain('lib/one.ts  breaks it no more');
  });

  it('shows a warning, and does not fail for it', async () => {
    const { ok, text } = await said({ rules: { 'own/no-bad': { severity: 'warn', reason: 'not there yet' } } });
    expect(ok).toBe(true);
    expect(text).toContain('Warning own/no-bad');
  });

  it('fails when a check cannot run, whatever the code is like', async () => {
    const broken: Tenet = { ...tenet, check: { finds: () => Promise.reject(new Error('no linter')) } };
    const { ok, text } = await said({ tenets: [broken] });
    expect(ok).toBe(false);
    expect(text).toContain('no linter');
  });
});

describe('a slow check', () => {
  const ran = async (files: Record<string, string>, { incremental = false, onlyAffected = false }) => {
    vi.spyOn(console, 'log').mockReturnValue();
    const asked: string[] = [];
    const tests: Tool = { name: 'tests', job: 'test', incremental, finds: async () => [asked.push('tests')].flatMap(() => []) };
    const slow: Tenet[] = [
      { id: 'own/tests', says: 'x', why: 'x', check: { slow: true, job: 'test', finds: ({ ask }) => ask('test') } },
      { id: 'own/network', says: 'x', why: 'x', check: { slow: true, finds: () => [asked.push('network')].flatMap(() => []) } },
    ];
    await check(projectOf(madeUp(files), { packs: [], tenets: [tenet, ...slow], tools: { test: tests } }, [], { onlyAffected }));
    return asked.toSorted();
  };

  it('runs once the quick ones hold, and not before', async () => {
    expect(await ran({ 'src/one.ts': 'good' }, {})).toEqual(['network', 'tests']);
    expect(await ran(FILES, {})).toEqual([]);
  });

  it('runs for a commit only when its tool can look at just what changed', async () => {
    const files = { 'src/one.ts': 'good' };
    expect(await ran(files, { onlyAffected: true, incremental: true })).toEqual(['tests']);
    expect(await ran(files, { onlyAffected: true })).toEqual([]);
    expect(vi.mocked(console.log).mock.calls.flat().join('\n')).toContain('Left for a push: own/tests, own/network');
  });
});

it('tries a commit message with the tenets about one, and no other', async () => {
  const short: Tenet = {
    id: 'own/short',
    says: 'Short',
    why: 'x',
    check: { onCommit: true, finds: ({ read }) => ((read('COMMIT_MSG') ?? '').length > 5 ? [{ says: 'long' }] : []) },
  };
  const project = projectOf(madeUp(FILES), { packs: [], tenets: [tenet, short] });
  expect(await messageProblems(project, 'fine')).toEqual([]);
  expect((await messageProblems(project, 'far too long')).join('')).toContain('✗ own/short');
});
