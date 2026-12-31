import { expect, it } from 'bun:test';
import { callsTo } from './calls';

const argsOf = (source: string) => callsTo(/\bcall\(/, source).map(({ args }) => args);

it('reads what each call is given, whatever its texts hold', () => {
  expect(argsOf('call(a, { b: [1, 2] })')).toEqual([['a', '{ b: [1, 2] }']]);
  expect(argsOf("call('a,)b', `x?y=1,2&z=${f(a, { b })}`, c)")).toEqual([["'a,)b'", '`x?y=1,2&z=${f(a, { b })}`', 'c']]);
  expect(argsOf("call('it\\'s', b)")).toEqual([["'it\\'s'", 'b']]);
  expect(argsOf('call()')).toEqual([[]]);
});

it('says where a call is, and what follows it', () => {
  expect(callsTo(/\bcall\(/, '\ncall(a) { }')).toEqual([{ line: 2, args: ['a'], after: ' { }' }]);
});

it('reads a text that never ends without hanging', () => {
  expect(argsOf(`call(\`${'${a}'.repeat(900)}`)).toHaveLength(1);
});
