import { describe, expect, it } from 'bun:test';
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { exampleProblems } from '../engine/examples';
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

  it('has sentences that its guide can end', () => {
    const texts = tenets.flatMap(({ tenet: { says, why, how = '', sign = '' } }) => [says, why, how, sign]);
    expect(texts.filter((text) => text.endsWith('.'))).toEqual([]);
  });
});

describe.concurrent('the example of', () => {
  it.each(tenets.filter(({ tenet }) => tenet.example).map(({ pack, tenet }) => [tenet.id, tenet, pack] as const))(
    '%s has each wrong line found, and no other',
    async (_, tenet, pack) => {
      expect(await exampleProblems(tenet, [...ALWAYS, pack], FOLDERS)).toEqual([]);
    },
    30_000,
  );
});
