import { describe, expect, it } from 'vitest';
import { linkSettings, referencesIn } from './linkSettings';

describe('linkSettings', () => {
  it('adds the settings to a file that extends nothing, keeping its comments', () => {
    expect(linkSettings('{\n  /* Bundler */\n  "include": ["src"]\n}', ['a.json'])).toBe(
      '{\n  "extends": ["a.json"],\n  /* Bundler */\n  "include": ["src"]\n}',
    );
  });

  it('puts them before what the file extends already', () => {
    expect(linkSettings('{ "extends": "own.json" }', ['a.json'])).toBe('{ "extends": ["a.json", "own.json"] }');
  });

  it('leaves a file that has them alone', () => {
    const linked = '{ "extends": "a.json" }';
    expect(linkSettings(linked, ['a.json'])).toBe(linked);
  });
});

describe('referencesIn', () => {
  it('names the configs a split one points to', () => {
    expect(referencesIn('{ "files": [], "references": [{ "path": "./tsconfig.app.json" }, { "path": "./server" }] }')).toEqual([
      './tsconfig.app.json',
      './server/tsconfig.json',
    ]);
    expect(referencesIn('{ "include": ["src"] }')).toEqual([]);
  });
});
