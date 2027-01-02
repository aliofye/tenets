import { expect, it } from 'bun:test';
import { projectOf } from '../engine/project';
import { madeUp } from '../engine/repo';
import type { Files } from '../engine/types';
import { requires } from './requires';

const check = requires({ when: { pattern: /serve\(/, files: ['server'] }, needs: { pattern: /SIGTERM/ }, says: 'never stops' });
const found = async (files: Files) => check.finds(projectOf(madeUp(files), { packs: [] }).repo);

it('names the place where the need first shows', async () => {
  expect(await found({ 'server/a.ts': 'one();\nserve();' })).toEqual([{ file: 'server/a.ts', line: 2, says: 'never stops', isWide: true }]);
});

it('is content when it is anywhere, or nothing needs it', async () => {
  expect(await found({ 'server/a.ts': 'serve();', 'lib/stop.ts': "on('SIGTERM')" })).toEqual([]);
  expect(await found({ 'web/a.ts': 'serve();' })).toEqual([]);
});

it('takes no comment, test or document for the thing itself', async () => {
  const told = { 'lib/a.ts': '// SIGTERM comes later', 'lib/a.test.ts': "emit('SIGTERM')", 'README.md': 'SIGTERM', 'pnpm-lock.yaml': 'SIGTERM: 1' };
  expect(await found({ 'server/a.ts': 'serve();', ...told })).toHaveLength(1);
});

it('does not take its own name in what Tenets wrote down for the thing it asks for', async () => {
  const needs = requires({ when: { pattern: /serve\(/ }, needs: { pattern: /problem-details/ }, says: 'has none' });
  const files = { 'src/main.ts': 'serve();\n', 'tenets.baseline.json': '{ "own/problem-details": { "src/main.ts": 1 } }\n' };
  const { repo } = projectOf(madeUp(files), { packs: [] });
  expect(await needs.finds(repo)).toEqual([{ file: 'src/main.ts', line: 1, says: 'has none', isWide: true }]);
});
