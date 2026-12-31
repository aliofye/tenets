import { afterEach, describe, expect, it, vi } from 'bun:test';
import { check, messageProblems } from './check';
import { projectOf } from './project';
import { madeUp } from './repo';
import type { Config, Tenet } from './types';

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
  const ok = await check(project, true);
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

  it('says how much no check looked at, so that a tick is not taken for all of it', async () => {
    const { ok, text } = await said({ tenets: [tenet, { id: 'own/kind', says: 'Errors are kind', why: 'People read them' }] }, { 'src/a.ts': 'good' });
    expect(ok).toBe(true);
    expect(text).toMatch(/✓ own +1 checked, 1 for a reviewer/);
    expect(text).toContain('bunx tenets guide --unchecked');
  });

  it('fails when a check cannot run, whatever the code is like', async () => {
    const broken: Tenet = { ...tenet, check: { finds: () => Promise.reject(new Error('no linter')) } };
    const { ok, text } = await said({ tenets: [broken] });
    expect(ok).toBe(false);
    expect(text).toContain('no linter');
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
