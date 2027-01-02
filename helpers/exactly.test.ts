import { expect, it } from 'bun:test';
import { exactly } from './exactly';

interface Run {
  id: string;
  note?: string;
}

const schemaOf = <T>(output: T) => ({ _zod: { output } });

// The type check is the test here: each `@ts-expect-error` fails it when it finds no error.
it('takes a schema that reads its type exactly, and turns down one that leaves out an optional field', () => {
  const whole = schemaOf<Run>({ id: 'a' });
  const loose = schemaOf<{ id: string }>({ id: 'a' });
  expect(exactly<Run>()(whole)).toBe(whole);
  // @ts-expect-error -- note is missing
  expect(exactly<Run>()(loose)).toBe(loose);
});
