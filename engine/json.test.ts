import { expect, it } from 'bun:test';
import { countsOf, fieldsIn, fieldsOf, textsOf } from './json';

it('reads the fields of what comes from outside, and none of what has none', () => {
  expect(fieldsIn('{"a":1}')).toEqual({ a: 1 });
  for (const value of [null, 'text', 3, [1], undefined]) {
    expect(fieldsOf(value)).toEqual({});
  }
});

it('keeps only the fields of the type asked for', () => {
  expect(textsOf({ check: 'tenets check', wrong: 3 })).toEqual({ check: 'tenets check' });
  expect(countsOf({ 'a.ts': 2, 'b.ts': 'many' })).toEqual({ 'a.ts': 2 });
});
