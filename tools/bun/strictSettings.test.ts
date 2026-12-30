import { describe, expect, it } from 'bun:test';
import { madeStrict, notStrict } from './strictSettings';

const optionsOf = (text: string) => (JSON.parse(text) as { compilerOptions: Record<string, unknown> }).compilerOptions;

describe('madeStrict', () => {
  it.each(['{}\n', '{ "include": ["src"] }', '{ "compilerOptions": {} }', '{ "compilerOptions": { "strict": false, "target": "ES2023" } }'])(
    'makes %s strict with settings of its own',
    (text) => {
      const made = madeStrict(text);
      expect(notStrict(made)).toEqual([]);
      expect(optionsOf(made)).toMatchObject({ strict: true, noUncheckedIndexedAccess: true });
      expect(madeStrict(made)).toBe(made);
    },
  );

  it('keeps comments and what else is there', () => {
    expect(madeStrict('{\n  // Theirs\n  "include": ["src"]\n}')).toContain('// Theirs');
  });
});
