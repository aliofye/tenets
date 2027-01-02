import { expect, it } from 'bun:test';
import { moodProblem } from './imperative';

it('tells the past and the present from the imperative', () => {
  for (const subject of [
    'feat: added a page',
    'fix(chat): fixes the scroll',
    'feat!: removing Node 18',
    'chore: renamed all of them',
    'fix: applied it',
    'made it',
  ]) {
    expect(moodProblem(subject)).toBeDefined();
  }
  for (const subject of [
    'feat: add a page',
    'fix: address the race',
    'docs: string theory',
    'fix: users see their orders',
    'feat: list every rule',
    'chore: release 0.7.0',
    'test: set it',
    'docs: testing guide',
    'feat: loading state for orders',
    'feat: named exports',
    'fix: links in the footer open here',
    'fix: logged-out users see a blank page',
  ]) {
    expect(moodProblem(subject)).toBeUndefined();
  }
});

it('wants no full stop, and lets three of them be', () => {
  expect(moodProblem('fix: mend it.')).toContain('full stop');
  expect(moodProblem('fix: wait for it...')).toBeUndefined();
  expect(moodProblem('chore: update lint, format, etc.')).toBeUndefined();
});
