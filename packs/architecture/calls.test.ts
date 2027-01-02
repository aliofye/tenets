import { expect, it } from 'bun:test';
import { lostIntervals, unparsedJson } from './calls';

it('finds JSON cast to a type, also over more lines', () => {
  expect(unparsedJson('const one = JSON.parse(\n  text,\n) as Order;')).toEqual([1]);
  expect(unparsedJson('const one = (await answer.json()) as { id: string };')).toEqual([1]);
  expect(unparsedJson('const one = JSON.parse(text) as { id: unknown; name: string };')).toEqual([1]);
  expect(unparsedJson('const one = JSON.parse(text) as { id: unknown } & Order;')).toEqual([1]);
  expect(unparsedJson('const one = JSON.parse(text) as { id: unknown } | Order;')).toEqual([1]);
  expect(unparsedJson('const one = JSON.parse(text) as { id: unknown } | null;')).toEqual([]);
  expect(
    unparsedJson(
      'const one = order.parse(await answer.json());\nconst two: unknown = JSON.parse(text);\nconst three = JSON.parse(text) as unknown;\nconst four = order.parse(JSON.parse(text)) as Order;\nconst five = JSON.parse(text) as Record<string, unknown>;\nconst seven = JSON.parse(text) as { id?: unknown; name: unknown };\nconst six = JSON.parse(JSON.stringify(order)) as Order;',
    ),
  ).toEqual([]);
});

it('finds a timer nobody can stop, and none that is kept', () => {
  expect(lostIntervals('start();\nsetInterval(poll, 5);')).toEqual([2]);
  expect(
    lostIntervals(
      'const timer = setInterval(poll, 5);\nconst other =\n  setInterval(poll, 5);\nsetInterval(poll, 5).unref();\nsetInterval(poll, 5)\n  .unref();\nstart(setInterval(poll, 5));',
    ),
  ).toEqual([]);
});
