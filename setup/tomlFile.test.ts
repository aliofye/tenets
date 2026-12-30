import { describe, expect, it } from 'bun:test';
import { addToTable, withTables } from './tomlFile';

const LAYOUT = '[fmt]\nprintWidth = 160\n\n[fmt.sortImports]\nignoreCase = false\n';

describe('withTables', () => {
  it('adds the tables a file lacks, and leaves the rest as it was', () => {
    expect(withTables('# Theirs\n[test]\nroot = "src"\n', LAYOUT)).toBe(`# Theirs\n[test]\nroot = "src"\n\n${LAYOUT}`);
  });

  it('keeps a table the file has, with all that is in it', () => {
    const theirs = '[fmt]\nsemi = false\n';
    expect(withTables(theirs, LAYOUT)).toBe(theirs);
  });
});

describe('addToTable', () => {
  const place = { table: 'fmt', key: 'ignorePatterns' };

  it('adds to the list of that table, and to no other', () => {
    const lint = '[lint]\nignorePatterns = ["gen"]\n\n';
    expect(addToTable(`${lint}[fmt]\nignorePatterns = ["dist"]\n`, place, ['db', 'dist'])).toBe(`${lint}[fmt]\nignorePatterns = ["dist", "**/db/**"]\n`);
  });

  it('makes the list when there is none', () => {
    expect(addToTable(LAYOUT, place, ['db'])).toBe(LAYOUT.replace('[fmt]\n', '[fmt]\nignorePatterns = ["**/db/**"]\n'));
  });

  it('leaves a file without the table alone', () => {
    expect(addToTable('[test]\n', place, ['db'])).toBe('[test]\n');
  });
});
