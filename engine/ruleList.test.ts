import { expect, it } from 'bun:test';
import { ruleList } from './ruleList';

it('says where each rule comes from, and counts them', () => {
  expect(ruleList([{ name: 'eqeqeq', from: 'typescript/no-coercion' }, { name: 'no-debugger' }])).toBe(
    [
      'eqeqeq       typescript/no-coercion',
      'no-debugger  preset',
      '',
      "2 lint rules are on: 1 named by a tenet or by this project, and 1 from the linter's presets",
    ].join('\n'),
  );
});
