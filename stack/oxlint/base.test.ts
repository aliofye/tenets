import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { STACK } from '..';
import { projectWith, runJob, samplesOf } from '../../core/__tests__/sampleProject';
import { withNeeds } from '../../core/project';

/** A file of its own length shows this one, in core/__tests__/sampleProject.test.ts. */
const SHOWN_ELSEWHERE = new Set(['max-lines']);

/** The rules a file turns on by name, without the plugin each comes from. */
const namedIn = (name: string): string[] => {
  const file = join(import.meta.dirname, 'rules', `${name}.json`);
  const text = existsSync(file) ? readFileSync(file, 'utf8') : '';
  return [...text.matchAll(/^\s*"(?:[\w-]+\/)?([\w-]+)": (?:\[\s*)?"error"/gm)].map(([, rule = '']) => rule);
};

// So that the samples stay a full list of what the next linter has to find.
it.each(STACK.filter(({ name }) => namedIn(name).length > 0))('has a sample of each rule $name turns on', async (base) => {
  const stack = withNeeds([base]);
  const { said } = await runJob('lint', projectWith(samplesOf(stack), stack), base);
  const found = new Set([...said.matchAll(/ [\w-]+\(([\w-]+)\):/g)].map(([, rule]) => rule));
  expect(namedIn(base.name).filter((rule) => !found.has(rule) && !SHOWN_ELSEWHERE.has(rule))).toEqual([]);
});
