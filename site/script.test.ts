import { expect, it } from 'bun:test';
import { buildScript } from './script';

it('builds for a browser, with the packs it shows', async () => {
  const { outputs } = await buildScript();
  expect(await outputs[0]?.text()).toContain('no-floating-promises');
});
