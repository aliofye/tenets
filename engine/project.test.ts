import { describe, expect, it } from 'bun:test';
import { projectOf, withNeeds } from './project';
import { madeUp } from './repo';
import type { Config, Pack, Tenet } from './types';

const tenet = (id: string): Tenet => ({ id, says: id, why: 'x' });
const base: Pack = { name: 'base', about: '', folders: { home: 'home' }, tenets: [tenet('base/one')] };
const top: Pack = { name: 'top', about: '', needs: [base], tenets: [tenet('top/one')] };
const project = (config: Partial<Config>, files = {}) => projectOf(madeUp(files), { packs: [top], ...config });

describe('a project', () => {
  it('has the packs it lists and those they need, each once, in order, and its own before another pack brings it', () => {
    const own = { ...base, about: 'with options' };
    expect(withNeeds([top, own]).map(({ name, about }) => [name, about])).toEqual([
      ['base', 'with options'],
      ['top', ''],
    ]);
  });

  it('turns off a tenet with a reason, and only one there is', () => {
    const { tenets, off } = project({ rules: { 'base/one': { severity: 'off', reason: 'not for us' } } });
    expect([tenets.map(({ id }) => id), off.map(({ reason }) => reason)]).toEqual([['top/one'], ['not for us']]);
    expect(() => project({ rules: { 'base/two': { severity: 'off', reason: 'x' } } })).toThrow('speaks of base/two');
    expect(() => project({ tenets: [tenet('top/one')] })).toThrow('Two tenets are called top/one');
  });

  it('has its own folders, its own code, and leaves out what a tool wrote', () => {
    const files = { 'src/one.ts': '', 'src/one.test.ts': '', 'src/made/two.ts': '', 'other/three.ts': '' };
    const { repo, fill } = project({ folders: { home: 'src' }, include: ['{home}'], ignores: ['{home}/made'] }, files);
    expect(repo.modules).toEqual(['src/one.ts']);
    expect(fill('in {home}/')).toBe('in src/');
  });

  it("is given the tool it uses already, by its packages and not its scripts, and a pack's own before that", async () => {
    const saying = (name: string) => ({ name, job: 'test' as const, finds: async () => [{ says: name }] });
    const packs = [{ ...base, tools: [saying('ours'), { ...saying('theirs'), detects: { packages: ['theirs'] } }] }];
    const asked = async (json: string, more: Pack[] = []) => {
      const [first] = await project({ packs: [...more, ...packs] }, { 'package.json': json }).repo.ask('test');
      return first?.says;
    };
    expect(await asked('{ "devDependencies": { "theirs": "1" } }')).toBe('theirs');
    expect(await asked('{ "scripts": { "theirs": "x" } }')).toBe('ours');
    expect(await asked('{ "devDependencies": { "theirs": "1" } }', [{ ...top, needs: [], tools: [saying('own')] }])).toBe('own');
  });

  it('can bring its own tool for a job, or have none', async () => {
    const linter = { name: 'own', job: 'lint' as const, finds: async () => [{ says: 'theirs' }] };
    expect(await project({ tools: { lint: linter } }).repo.ask('lint')).toEqual([{ says: 'theirs' }]);
    const packs = [{ ...top, tools: [linter] }];
    expect(await project({ packs, tools: { lint: false } }).repo.ask('lint')).toEqual([]);
  });
});
