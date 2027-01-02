import { afterEach, describe, expect, it, vi } from 'bun:test';
import { check, doubtsIn, messageProblems } from './check';
import { projectOf } from './project';
import { madeUp } from './repo';
import type { Config, Project, Tenet, Tool } from './types';

const tenet: Tenet = {
  id: 'own/no-bad',
  says: 'Nothing is bad in {server}/',
  why: 'It spreads',
  how: 'Make it good',
  check: { finds: ({ modules, read }) => modules.filter((file) => read(file)?.includes('bad') === true).map((file) => ({ file, line: 1, says: 'bad' })) },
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
    for (const part of ['✗ own/no-bad: Nothing is bad in src/', 'Why: It spreads', 'How: Make it good', 'src/one.ts:1  bad', 'src/two.ts:1  bad']) {
      expect(text).toContain(part);
    }
  });

  it('lets past what the project ignores, and says when that is not needed', async () => {
    expect(await said({ rules: { 'own/no-bad': { ignores: { 'src/one.ts': 'old', 'src/two.ts': 'old' } } } })).toMatchObject({ ok: true });
    expect(await said({ rules: { 'own/no-bad': { severity: 'off', reason: 'we like it' } } })).toMatchObject({ ok: true });
    const { ok, text } = await said({ rules: { 'own/no-bad': { ignores: { src: 'old', 'lib/one.ts': 'gone' } } } });
    expect(ok).toBe(false);
    expect(text).toContain('lib/one.ts  breaks it no more');
  });

  it('says one thing when all holds', async () => {
    const { ok, text } = await said({}, { 'src/one.ts': 'good' });
    expect(ok).toBe(true);
    expect(text).toMatch(/^All 1 checked tenets hold \(\S+s\)$/);
  });

  it('fails when a check cannot run, whatever the code is like', async () => {
    const broken: Tenet = {
      ...tenet,
      check: {
        finds: async () => {
          throw new Error('no linter');
        },
      },
    };
    const { ok, text } = await said({ tenets: [broken] });
    expect(ok).toBe(false);
    expect(text).toContain('no linter');
  });
});

describe('what a check cannot be sure of', () => {
  const unsure: Tenet = { ...tenet, id: 'own/maybe', severity: 'warn' };
  const project = (config: Partial<Config>, changed?: Project['changed']) =>
    projectOf(madeUp(FILES), { packs: [], tenets: [unsure], ...config }, [], { changed });
  const found = async (...given: Parameters<typeof project>) => {
    const doubts = await doubtsIn(project(...given), false);
    return doubts.map(({ tenet: { id }, findings }) => [id, ...findings.map(({ file, says }) => file ?? says)]);
  };

  it('stops nobody and is not spoken of, unless the project is sure', async () => {
    const { ok, text } = await said({ tenets: [tenet, unsure], rules: { 'own/no-bad': { severity: 'warn', reason: 'not there yet' } } });
    expect([ok, text]).toEqual([true, expect.stringMatching(/^All 0 checked tenets hold/)]);
    expect(await said({ tenets: [unsure], rules: { 'own/maybe': { severity: 'error' } } })).toMatchObject({ ok: false });
  });

  it('is for the review: what is in the change, or all of it when nothing is reviewed', async () => {
    expect(await found({})).toEqual([['own/maybe', 'src/one.ts', 'src/two.ts']]);
    const spans = [
      { file: 'src/one.ts', from: 1, to: 3 },
      { file: 'src/two.ts', from: 2, to: 3 },
    ];
    expect(await found({}, { base: 'a', spans })).toEqual([['own/maybe', 'src/one.ts']]);
    expect(await found({ rules: { 'own/maybe': { ignores: { 'src/one.ts': 'fine' } } } })).toEqual([['own/maybe', 'src/two.ts']]);
    expect(await found({ tenets: [tenet] })).toEqual([]);
  });

  it('may be one check of a tenet, whose others still stop', async () => {
    const both: Tenet = {
      ...tenet,
      check: [{ finds: () => [{ file: 'src/fine.ts', says: 'sure' }] }, { severity: 'warn', finds: () => [{ file: 'src/one.ts', says: 'maybe' }] }],
    };
    const { ok, text } = await said({ tenets: [both] });
    expect([ok, text.includes('sure'), text.includes('maybe')]).toEqual([false, true, false]);
    // A file ignored for what one check says is not called needless by the other.
    const rules: Config['rules'] = { 'own/no-bad': { ignores: { 'src/fine.ts': 'ours', 'src/one.ts': 'ours' } } };
    expect(await said({ tenets: [both], rules })).toMatchObject({ ok: true });
    expect(await found({ tenets: [both] })).toEqual([['own/no-bad', 'src/one.ts']]);
  });

  it('is shown for a whole project once the change touches the file, or puts its tenet in question', async () => {
    const wide: Tenet = { ...unsure, check: { finds: () => [{ file: 'src/one.ts', line: 1, says: 'has none', isWide: true }] } };
    const shown = async (file: string, questioned: Tenet[]) => {
      const reviewed = project({ tenets: [wide] }, { base: 'a', spans: [{ file, from: 9, to: 9 }] });
      const doubts = await doubtsIn(reviewed, false, questioned);
      return doubts.length;
    };
    expect([await shown('src/one.ts', []), await shown('src/two.ts', []), await shown('src/two.ts', [wide])]).toEqual([1, 0, 1]);
  });

  it('tells of a file that is ignored for no reason any more, when all is asked for', async () => {
    const rules: Config['rules'] = { 'own/maybe': { ignores: { 'src/fine.ts': 'old' } } };
    expect(await found({ rules })).toEqual([['own/maybe', 'src/one.ts', 'src/two.ts', 'src/fine.ts']]);
    expect(await found({ rules }, { base: 'a', spans: [] })).toEqual([]);
  });

  it('says so when it could not look', async () => {
    const broken: Tenet = {
      ...unsure,
      check: {
        finds: async () => {
          throw new Error('no network');
        },
      },
    };
    expect(await found({ tenets: [broken] }, { base: 'a', spans: [] })).toEqual([['own/maybe', 'could not be checked: no network']]);
  });
});

describe('a slow check', () => {
  it('leaves the quick checks of its tenet to a commit', async () => {
    const both: Tenet = {
      id: 'own/both',
      says: 'x',
      why: 'x',
      check: [{ finds: () => [{ file: 'a.ts', says: 'quick' }] }, { slow: true, finds: () => [{ file: 'a.ts', says: 'slow' }] }],
    };
    const print = vi.spyOn(console, 'log').mockImplementation(() => undefined);
    const holds = await check(projectOf(madeUp({ 'a.ts': '' }), { packs: [], tenets: [both] }, [], { onlyAffected: true }));
    const text = print.mock.calls.flat().join('\n');
    print.mockRestore();
    expect([holds, text.includes('quick'), text.includes('slow')]).toEqual([false, true, false]);
  });

  const ran = async (files: Record<string, string>, { incremental = false, onlyAffected = false }) => {
    vi.spyOn(console, 'log').mockReturnValue();
    const asked: string[] = [];
    const tests: Tool = { name: 'tests', job: 'test', incremental, finds: async () => [asked.push('tests')].flatMap(() => []) };
    const slow: Tenet[] = [
      { id: 'own/tests', says: 'x', why: 'x', check: { slow: true, job: 'test', finds: async ({ ask }) => ask('test') } },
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
  expect(await messageProblems(project, 'far too long')).toMatchObject([{ stops: true, says: expect.stringContaining('✗ own/short') }]);
  const lenient = projectOf(madeUp(FILES), { packs: [], tenets: [short], rules: { 'own/short': { severity: 'warn', reason: 'for now' } } });
  expect(await messageProblems(lenient, 'far too long')).toMatchObject([{ stops: false, says: expect.stringContaining('May break own/short') }]);
});
