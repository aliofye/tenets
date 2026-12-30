import { expect, it } from 'vitest';
import { ruleBreaks } from './ownRules';

const FILES: Record<string, string> = {
  'web/One.tsx': "const isOver = run.status === 'done';\n// status === 'done'\nconst wasOver = old.status === 'done';",
  'web/Two.tsx': 'const fine = run.can.stop;',
  'server/three.ts': "const isOver = run.status === 'done';",
};
const read = (file: string) => FILES[file] ?? null;
const rule = { name: 'the server decides', why: 'read run.can', covers: ['web'], finds: /status === 'done'/ };
const found = (more: object) => ruleBreaks({ ...rule, ...more }, Object.keys(FILES), read).map((text) => text.split('\n')[0]);

it('finds each line that breaks a rule, where the rule holds', () => {
  expect(ruleBreaks(rule, Object.keys(FILES), read)[0]).toBe('web/One.tsx:1: the server decides\n  read run.can');
  expect(found({})).toEqual(['web/One.tsx:1: the server decides', 'web/One.tsx:3: the server decides']);
  expect(found({ except: { 'web/One.tsx': 'it measures' } })).toEqual([]);
  expect(found({ finds: (source: string) => (source.includes('fine') ? [1] : []) })).toEqual(['web/Two.tsx:1: the server decides']);
});

it('lets old code break it as often as listed, and asks for the list to shrink', () => {
  expect(found({ still: { 'web/One.tsx': 2 } })).toEqual([]);
  expect(found({ still: { 'web/One.tsx': 1 } })).toHaveLength(2);
  expect(found({ still: { 'web/One.tsx': 3, 'web/Gone.tsx': 1 } })).toEqual(['web/One.tsx: the server decides', 'web/Gone.tsx: the server decides']);
});
