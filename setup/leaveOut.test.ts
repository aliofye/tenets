import { describe, expect, it } from 'bun:test';
import { addToList, withList } from './leaveOut';

describe('addToList', () => {
  it('adds to the list a config has, whatever its quotes', () => {
    expect(addToList("export default { ignorePatterns: ['dist'] };", 'ignorePatterns', ['components/ui'])).toBe(
      "export default { ignorePatterns: ['dist', '**/components/ui/**'] };",
    );
    expect(addToList('{ "ignorePatterns": ["dist"] }', 'ignorePatterns', ['db'])).toBe('{ "ignorePatterns": ["dist", "**/db/**"] }');
  });

  it('makes the list when there is none, without taking another for it', () => {
    expect(addToList('{\n  // Theirs\n  "ignoreDependencies": ["one"]\n}', 'ignore', ['db'])).toBe(
      '{\n  "ignore": ["**/db/**"],\n  // Theirs\n  "ignoreDependencies": ["one"]\n}',
    );
  });

  it('leaves a list that covers the folder alone', () => {
    const covered = '{ "ignore": ["web/components/ui/**"] }';
    expect(addToList(covered, 'ignore', ['components/ui'])).toBe(covered);
  });
});

describe('withList', () => {
  it('keeps what the tool takes by itself, and the one text that stood there', () => {
    expect(withList('{ "ignore": [] }', 'entry', ['{index,main}.ts'])).toBe('{\n  "entry": ["{index,main}.ts"], "ignore": [] }');
    expect(withList('{ "entry": "src/a.ts" }', 'entry', ['index.ts'])).toBe('{ "entry": ["src/a.ts"] }');
    expect(withList("export default { entry: ['a.ts'] };", 'entry', ['index.ts'])).toBe("export default { entry: ['a.ts'] };");
    expect(withList('export default { ignore: [] };', 'entry', ['index.ts'])).toBe('export default {\n  entry: ["index.ts"], ignore: [] };');
  });
});
