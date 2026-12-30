import { expect, it } from 'vitest';
import { layerBreaks } from './imports';
import { hiddenInputs, pureRule } from './pure';

const FILES: Record<string, string> = {
  'server/reports/build/totals.ts':
    "import { join } from 'node:path';\nimport { readFileSync } from 'node:fs';\nimport { db } from '../../store/db';\nimport { ask } from 'sdk';\nconst made = Date.now();\nconst day = new Date(given);",
  'server/reports/reportsService.ts': "import { readFileSync } from 'node:fs';\nconst made = Date.now();",
};
const read = (file: string) => FILES[file] ?? '';
const PURE = ['server/*/build'];

it('keeps a pure module from reading, writing or calling what has a door', () => {
  const rules = pureRule(PURE, [{ to: 'sdk', from: [], why: 'x' }]);
  expect(layerBreaks(rules, Object.keys(FILES), read).map((line) => line.split(': ')[0])).toEqual([
    'server/reports/build/totals.ts imports server/store/db',
    'server/reports/build/totals.ts imports node:fs',
    'server/reports/build/totals.ts imports sdk',
  ]);
});

it('finds an input nobody passed in, such as the time', () => {
  expect(hiddenInputs(PURE, Object.keys(FILES), read).map((text) => text.split('\n')[0])).toEqual([
    'server/reports/build/totals.ts:5: const made = Date.now();',
  ]);
});
