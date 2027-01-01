import { describe, expect, it } from 'bun:test';
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { exampleProblems } from '../engine/examples';
import { byPlace, toldNowhere } from '../engine/folders';
import { guidesOf } from '../engine/guide';
import { projectOf } from '../engine/project';
import { madeUp } from '../engine/repo';
import { ALWAYS, PACKS } from './all';

const packs = Object.values(PACKS).map((make) => make());
/** Modules that only compute, for the tenet about them. */
const FOLDERS = { pure: '{server}/*/build' };
const tenets = packs.flatMap((pack) => (pack.tenets ?? []).map((tenet) => ({ pack, tenet })));

describe('every pack', () => {
  it('has a folder of its name, a guide, and tenets by its name', () => {
    const folders = readdirSync(import.meta.dirname, { withFileTypes: true }).filter((entry) => entry.isDirectory());
    expect(folders.map(({ name }) => name).toSorted()).toEqual(packs.map(({ name }) => name).toSorted());
    expect(packs.filter(({ directory = '' }) => !existsSync(join(directory, 'guide.md')))).toEqual([]);
    expect(tenets.filter(({ pack, tenet }) => !tenet.id.startsWith(`${pack.name}/`))).toEqual([]);
  });

  it('asks where code is only in a tenet that waits for the structure pack, since any project can have the others', () => {
    const others = tenets.filter(({ pack, tenet }) => pack.name !== 'structure' && tenet.withPack === undefined).map(({ tenet }) => tenet);
    expect(others.filter((tenet) => /\{[a-z]+[A-Za-z]*\}\//.test(JSON.stringify(tenet))).map(({ id }) => id)).toEqual([]);
    const project = projectOf(madeUp({ 'lib/one.ts': '' }), { packs: packs.filter(({ name }) => name !== 'structure') });
    expect(toldNowhere(project, byPlace(project, project.tenets).nowhere)).toBeUndefined();
    expect(
      guidesOf(project)
        .filter(({ text }) => /\{[a-z]+[A-Za-z]*\}/.test(text))
        .map(({ name }) => name),
    ).toEqual([]);
    expect(project.waiting.every(({ withPack }) => withPack === 'structure')).toBe(true);
  });

  it('has sentences that its guide can end', () => {
    const texts = tenets.flatMap(({ tenet: { says, why, how = '', sign = '' } }) => [says, why, how, sign]);
    expect(texts.filter((text) => text.endsWith('.'))).toEqual([]);
  });
});

describe.concurrent('the example of', () => {
  it.each(tenets.filter(({ tenet }) => tenet.example).map(({ pack, tenet }) => [tenet.id, tenet, pack] as const))(
    '%s has each wrong line found, and no other',
    async (_, tenet, pack) => {
      expect(await exampleProblems(tenet, [...ALWAYS, pack, ...packs.filter(({ name }) => name === tenet.withPack)], FOLDERS)).toEqual([]);
    },
    30_000,
  );
});
