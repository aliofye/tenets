import { describe, expect, it } from 'vitest';
import { breaking, type RatchetRule, stale } from './ratchet';

const sources: Record<string, string> = { 'a.ts': 'bad bad', 'b.ts': 'bad', 'c.ts': 'fine' };
const rule = (still: Record<string, number>): RatchetRule => ({ why: 'no bad', covers: () => true, count: (source) => source.split('bad').length - 1, still });

describe('a rule a project is still taking on', () => {
  it('lets a listed file break it as often as listed, and no other', () => {
    expect(breaking(rule({ 'a.ts': 2 }), Object.keys(sources), (file) => sources[file] ?? '')).toEqual(['b.ts: 1, allowed 0']);
  });

  it('asks for the list to shrink once a file is better, or gone', () => {
    expect(stale(rule({ 'a.ts': 3, 'gone.ts': 1 }), (file) => sources[file] ?? null)).toEqual(['a.ts: 2, listed 3', 'gone.ts: gone']);
  });
});
