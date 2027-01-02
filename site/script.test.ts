import { expect, it } from 'bun:test';
import { runInNewContext } from 'node:vm';
import { buildScript } from './script';

it('starts where there is no more than a browser has, and gets as far as the page', async () => {
  const { outputs } = await buildScript();
  const script = (await outputs[0]?.text()) ?? '';
  expect(script).toContain('no-floating-promises');
  expect(() => {
    runInNewContext(script, { navigator, URL, AbortSignal, AbortController, TextEncoder, TextDecoder });
  }).toThrow('document is not defined');
});
