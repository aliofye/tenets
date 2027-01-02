import { expect, it } from 'bun:test';
import type { Finding, Repo } from '../engine/types';
import { lint } from './tools';

const found: Finding[] = ['web/a.ts', 'web/stores/a.ts', 'server/a.ts'].map((file) => ({ file, says: 'wrong', rule: 'x/y' }));
const repo = { where: (patterns: string[]) => patterns, ask: async () => found } as unknown as Repo;
const filesOf = async (more: Parameters<typeof lint>[1]) => {
  const left = await lint({ 'x/y': 'error' }, more).finds(repo);
  return left.map(({ file }) => file);
};

it('gives each tenet what is in its own files, where two share a rule', async () => {
  expect(await filesOf({ files: ['web'], ignores: ['web/stores'] })).toEqual(['web/a.ts']);
  expect(await filesOf({ files: ['server'] })).toEqual(['server/a.ts']);
  expect(await filesOf({})).toHaveLength(3);
});
