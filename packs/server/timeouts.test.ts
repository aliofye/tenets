import { expect, it } from 'bun:test';
import { unboundedFetches } from './timeouts';

it.each([
  ['fetch(url)', 1],
  ["fetch(`${base}/a`, { method: 'POST', body: JSON.stringify({ a, b }) })", 1],
  ['fetch(url, { signal: AbortSignal.timeout(5000) })', 0],
  ['fetch(url, { method, signal })', 0],
  ['fetch(url, { ...options })', 0],
  ['fetch(url, options)', 0],
  ['fetch(new Request(url, { signal }))', 0],
  ['app.fetch(request)', 0],
  ['fetch(`${base}?fields=a,b`)', 1],
  ["fetch(url, { body: 'a}', signal })", 0],
  ['Bun.serve({ async fetch(r) {} })', 0],
  ['Bun.serve({ fetch() { return page; } })', 0],
  ['type Client = { fetch(url: string): void }', 0],
  ['fetch(r)', 0],
  ['// Never write fetch(url)', 0],
  ['prefetch(url)', 0],
])('%s waits for ever: %p', (source, times) => {
  expect(unboundedFetches(source)).toHaveLength(times);
});
