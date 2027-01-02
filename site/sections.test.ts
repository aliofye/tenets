import { expect, it, setDefaultTimeout } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { packs } from './page';
import { ruleCount } from './ruleCount';
import { RELEASE } from './sections';

// The linter itself is asked for its rules, which a busy computer keeps waiting.
setDefaultTimeout(30_000);

const README = readFileSync(join(import.meta.dirname, '../README.md'), 'utf8');

it('has the README say how many lint rules are on, to the hundred', async () => {
  const [, said] = /more than (?<count>\d+) lint rules/.exec(README) ?? [];
  expect(Math.floor((await ruleCount(packs)) / 100) * 100).toBe(Number(said));
});

it('has the README run the version that is out', () => {
  const commands = README.match(/^bunx github:\S+/gm);
  expect(new Set(commands)).toEqual(new Set([RELEASE]));
});
