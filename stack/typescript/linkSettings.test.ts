import { describe, expect, it } from 'vitest';
import { linkSettings, referencesIn } from './linkSettings';

describe('linkSettings', () => {
  it('adds the settings to a file that extends nothing, keeping its comments', () => {
    expect(linkSettings('{\n  /* Bundler */\n  "include": ["src"]\n}', ['a.json'], 'last')).toBe(
      '{\n  "extends": ["a.json"],\n  /* Bundler */\n  "include": ["src"]\n}',
    );
  });

  it('puts them before or after what the file extends already', () => {
    expect(linkSettings('{ "extends": "expo.json" }', ['a.json'], 'last')).toBe('{ "extends": ["expo.json", "a.json"] }');
    expect(linkSettings('{ "extends": ["a.json", "own.json"] }', ['a.json', 'b.json'], 'first')).toBe('{ "extends": ["a.json", "b.json", "own.json"] }');
  });

  it('leaves a file that has them alone', () => {
    const linked = '{ "extends": "a.json" }';
    expect(linkSettings(linked, ['a.json'], 'last')).toBe(linked);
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
