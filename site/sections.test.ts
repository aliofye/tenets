import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { RELEASE } from './sections';

it('has the README run the version that is out', () => {
  const commands = readFileSync(join(import.meta.dirname, '../README.md'), 'utf8').match(/^bunx github:\S+/gm);
  expect(new Set(commands)).toEqual(new Set([RELEASE]));
});
