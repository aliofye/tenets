import { expect, it } from 'bun:test';
import { mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { copyHelper, helperList } from './copy';

const project = () => mkdtempSync(join(tmpdir(), 'tenets-copy-'));

it('copies a helper with its test and what it builds on, to the folder it is given', () => {
  const root = project();
  expect(copyHelper(root, 'serial', 'server/util').wrote).toEqual([
    'server/util/background.test.ts',
    'server/util/background.ts',
    'server/util/serial.test.ts',
    'server/util/serial.ts',
  ]);
  expect(copyHelper(root, 'fill', 'shared').wrote).toEqual(['shared/fill.test.ts', 'shared/fill.ts']);
  expect(() => copyHelper(root, 'fill', undefined)).toThrow('Say which folder it goes in');
});

it('never touches a file the project has', () => {
  const root = project();
  copyHelper(root, 'fill', '.');
  writeFileSync(join(root, 'fill.ts'), 'their own');
  expect(copyHelper(root, 'fill', '.')).toEqual({ wrote: [], kept: ['fill.test.ts', 'fill.ts'] });
  expect(readFileSync(join(root, 'fill.ts'), 'utf8')).toBe('their own');
});

it('knows every helper there is, and names them for one it does not know', () => {
  const helpers = [...new Set(readdirSync(join(import.meta.dirname, '../helpers')).map((file) => file.split('.')[0] ?? ''))];
  for (const name of helpers) {
    expect(helperList()).toContain(`  ${name} `);
  }
  expect(() => copyHelper(project(), 'magic', 'src')).toThrow('There is no helper "magic". There are:\n  serial');
});
