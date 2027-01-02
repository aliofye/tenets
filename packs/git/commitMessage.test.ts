import { describe, expect, it } from 'bun:test';
import { subjectProblem } from './commitMessage';

describe('a commit subject', () => {
  it('has a type, with or without a scope or a breaking mark', () => {
    for (const subject of [
      'feat: Runs show progress',
      'fix(chat): Answers clear at once',
      'feat!: Jobs run on the server',
      "Merge branch 'main'",
      'fixup! feat: Page',
      'revert: feat: Page',
      'Reapply "feat: Page"',
      'feat(API): Page',
      'fix(@acme/ui): Page',
      'fix(web, server): Page',
    ]) {
      expect(subjectProblem(subject)).toBeUndefined();
    }
  });

  it('is refused without a known type, with nothing after it, or when it is too long', () => {
    for (const subject of ['Add the page', 'feature: Page', 'feat:no space', 'feat: ', 'feat(): Page', `feat: ${'x'.repeat(70)}`]) {
      expect(subjectProblem(subject)).toBeTruthy();
    }
  });

  it('takes types and a length of the project itself', () => {
    expect(subjectProblem('idea: One', { types: ['idea'] })).toBeUndefined();
    expect(subjectProblem('feat: One two', { letters: 8 })).toContain('over 8');
  });
});
