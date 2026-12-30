import { expect, it } from 'bun:test';
import { sessionBreaks } from './sessionLoops';

it("finds a break in a for await loop's block or its one statement", () => {
  expect(
    sessionBreaks("for await (const message of messages) {\n  if (message.type !== 'result') continue;\n  if (message.subtype !== 'success') break;\n}"),
  ).toEqual([3]);
  expect(sessionBreaks("for await (const message of messages) if (message.type === 'result') break;")).toEqual([1]);
});

it('lets a loop return or throw, and other loops break', () => {
  expect(
    sessionBreaks(
      "for await (const message of messages) {\n  if (message.error) throw new Error('x');\n  return message;\n}\nfor (const item of items) if (item) break;",
    ),
  ).toEqual([]);
});
