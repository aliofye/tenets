import { describe, expect, it } from 'bun:test';
import { beyond, nextBaseline } from './baseline';

const breaks = (...files: string[]) => files.map((file, index) => ({ file, line: index + 1, says: 'bad' }));

describe('a baseline', () => {
  it('lets a file break a tenet as often as it did, and no other', () => {
    expect(beyond(breaks('a.ts', 'a.ts', 'b.ts'), { 'a.ts': 2 })).toEqual([{ file: 'b.ts', line: 3, says: 'bad' }]);
    expect(beyond(breaks('a.ts', 'a.ts', 'a.ts'), { 'a.ts': 2 })).toHaveLength(3);
  });

  it('asks to be lowered once a file is better, or gone', () => {
    expect(beyond(breaks('a.ts'), { 'a.ts': 2, 'gone.ts': 1 }).map(({ file }) => file)).toEqual(['a.ts', 'gone.ts']);
    expect(beyond([], { 'gone.ts': 1 }, true)).toEqual([]);
  });

  it('takes all there is the first time, and only goes down after, but for what is asked for', () => {
    const first = nextBaseline(null, { 'x/one': breaks('a.ts', 'a.ts'), 'x/two': [] }, []);
    expect(first).toEqual({ 'x/one': { 'a.ts': 2 } });
    const later = { 'x/one': breaks('a.ts', 'b.ts'), 'x/two': breaks('c.ts') };
    expect(nextBaseline(first, later, [])).toEqual({ 'x/one': { 'a.ts': 1 } });
    expect(nextBaseline(first, later, ['x/two'])).toEqual({ 'x/one': { 'a.ts': 1 }, 'x/two': { 'c.ts': 1 } });
  });
});
