import { describe, expect, it } from 'bun:test';
import { libOf, looseIn, madeStrict, notStrict } from './strictSettings';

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

describe('looseIn', () => {
  const files: Record<string, string> = {
    'tsconfig.json': '{ "extends": "@team/tsconfig", "compilerOptions": { "noImplicitReturns": false } }',
    'packages/web/tsconfig.json': '{\n  "extends": ["../../base.json", "@team/tsconfig/strict"]\n}',
    'alone/tsconfig.json': '{ "extends": "./missing" }',
    'base.json': '{ "extends": "./base.json", "compilerOptions": { "noImplicitReturns": true } }',
    'apps/web/tsconfig.json': '{ "compilerOptions": {}, "extends": "@web/tsconfig" }',
    'apps/web/node_modules/@web/tsconfig/tsconfig.json': madeStrict('{}'),
    'last/tsconfig.json': '{ "extends": ["../node_modules/@team/tsconfig/strict.json", "./loose.json"] }',
    'last/loose.json': '{ "compilerOptions": { "strict": false } }',
    'node_modules/@team/tsconfig/tsconfig.json': madeStrict('{}'),
    'node_modules/@team/tsconfig/strict.json': madeStrict('{}'),
  };
  const read = (file: string) => files[file] ?? null;

  it('counts the settings of what a tsconfig.json builds on, unless it says otherwise', () => {
    expect(looseIn('tsconfig.json', read)).toEqual(['noImplicitReturns']);
    expect(looseIn('packages/web/tsconfig.json', read)).toEqual([]);
  });

  it('finds a package beside the tsconfig.json that names it, wherever in the file it does', () => {
    expect(looseIn('apps/web/tsconfig.json', read)).toEqual([]);
  });

  it('believes the last of several, as TypeScript does', () => {
    expect(looseIn('last/tsconfig.json', read)).toEqual(['strict']);
  });

  it('finds a setting missing when nothing sets it', () => {
    expect(looseIn('alone/tsconfig.json', read)).toContain('strict');
  });

  it('reads no comment as a setting, and sees a part of strict that is turned off again', () => {
    const said = '{ "compilerOptions": { /* all */ "strict": true, // "noImplicitReturns": true,\n "strictNullChecks": false, } }';
    expect(looseIn('a.json', () => said)).toEqual([
      'noImplicitOverride',
      'noFallthroughCasesInSwitch',
      'noImplicitReturns',
      'noUncheckedIndexedAccess',
      'strictNullChecks',
    ]);
  });
});

describe('libOf', () => {
  it.each([
    ['{ "target": "es6" }', 2015],
    ['{ "target": "ES2020", "lib": ["ES2022", "DOM"] }', 2022],
    ['{ "lib": ["ES2021.String", "ES2019"] }', 2021],
    ['{ "target": "ESNext" }', Infinity],
    ['{ "strict": true }', undefined],
  ])('reads the year from %s', (options, year) => {
    expect(libOf('tsconfig.json', () => `{ "compilerOptions": ${options} }`)).toBe(year);
  });
});
