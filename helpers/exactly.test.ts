import { expect, expectTypeOf, it } from 'bun:test';
import { exactly } from './exactly';

interface Run {
  id: string;
  note?: string;
}

const schemaOf = <T>(output: T) => ({ _zod: { output } });

// The type check is the test here: what differs is asked for as a second argument, which nobody gives.
it('takes a schema that reads its type exactly, and turns down one that leaves out an optional field', () => {
  const whole = schemaOf<Run>({ id: 'a' });
  const check = exactly<Run>();
  expect(check(whole)).toBe(whole);
  expectTypeOf<Parameters<typeof check<typeof whole>>['length']>().toEqualTypeOf<1>();
  expectTypeOf<Parameters<typeof check<{ _zod: { output: { id: string } } }>>['length']>().toEqualTypeOf<2>();
});
