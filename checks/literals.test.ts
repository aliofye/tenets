import { describe, expect, it } from 'bun:test';
import { literals } from './literals';

describe('literals', () => {
  it('measures strings in either quote, escapes as written', () => {
    expect(literals(`const a = 'one';\nconst b = "two \\" three";`)).toEqual([
      { line: 1, length: 3 },
      { line: 2, length: 12 },
    ]);
  });

  it("measures a template's own text, not the code in its ${…}, and a literal in that code on its own", () => {
    expect(literals("const a = `Hi ${name ?? 'you'}, ${count} {runs}`;")).toEqual([
      { line: 1, length: 3 },
      { line: 1, length: 12 },
    ]);
    expect(literals('const a = `outer ${`inner ${deep}`} end ${{ a: 1 }.a}`;')).toEqual([
      { line: 1, length: 6 },
      { line: 1, length: 11 },
    ]);
  });

  it('measures literals joined with + as one, however they are split', () => {
    expect(literals("const a = 'one ' +\n  'two ' + `three ${'x'}`;")).toEqual([
      { line: 1, length: 14 },
      { line: 2, length: 1 },
    ]);
    expect(literals("const a = 'one' + name + 'two';")).toEqual([
      { line: 1, length: 3 },
      { line: 1, length: 3 },
    ]);
  });

  it('steps over comments and regular expressions, and tells a division from a regular expression', () => {
    const source = [
      "// 'not a string'",
      "/* a block 'comment' */ const re = /['\"`]/g;",
      'const half = total / 2; const other = (a) / 2;',
      "const quoted = /[/'']/.test(x) ? 'yes' : \"no\";",
      "if (x) return /'/.test(y);",
    ].join('\n');
    expect(literals(source)).toEqual([
      { line: 4, length: 3 },
      { line: 4, length: 2 },
    ]);
  });
});
