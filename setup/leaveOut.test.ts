import { describe, expect, it } from 'bun:test';
import { addToList } from './leaveOut';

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
