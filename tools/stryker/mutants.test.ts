import { expect, it } from 'bun:test';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { patternsFor, readMutants, sampled } from './mutants';

it('takes lines from all over a change that is too large for the time there is', () => {
  const spans = [
    { file: 'a.ts', from: 1, to: 6 },
    { file: 'b.ts', from: 1, to: 2 },
  ];
  expect(sampled(spans, 8)).toEqual(spans);
  expect(sampled(spans, 4).map(({ file, from }) => `${file}:${from}`)).toEqual(['a.ts:1', 'a.ts:3', 'a.ts:5', 'b.ts:1']);
});

it('names a file whose name reads as a pattern in a way that means only that file', () => {
  const spans = [
    { file: 'app/(tabs)/a b.ts', from: 1, to: 6 },
    { file: 'app/[id]/p.ts', from: 1, to: 2 },
    { file: 'app/[id]/p.ts', from: 4, to: 4 },
  ];
  expect(patternsFor(spans)).toEqual(['app/(tabs)/a b.ts:1-6', 'app/[[]id[]]/p.ts']);
});

it('counts a bug that ran out of time as unknown, and not as noticed', () => {
  const folder = mkdtempSync(join(tmpdir(), 'tenets-events-'));
  try {
    const location = { start: { line: 1, column: 1 }, end: { line: 1, column: 2 } };
    for (const [index, status] of ['Killed', 'Timeout'].entries()) {
      writeFileSync(join(folder, `${index}-onMutantTested.json`), JSON.stringify({ fileName: '/copy/a.ts', status, location }));
    }
    const read = readMutants(folder, { copy: '/copy', root: '/root', spans: [{ file: 'a.ts', from: 1, to: 1 }] });
    expect(read).toEqual({ tried: 1, unknown: 1, unnoticed: [] });
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
});
