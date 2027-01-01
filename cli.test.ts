import { afterAll, expect, it } from 'bun:test';
import { mkdirSync, mkdtempSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { runTool } from './engine/runTool';

const ROOT = realpathSync(mkdtempSync(join(tmpdir(), 'tenets-cli-')));
afterAll(() => rmSync(ROOT, { recursive: true, force: true }));

it("keeps the settings in a project's .env from what it runs, and passes on those of the person", async () => {
  mkdirSync(join(ROOT, 'node_modules/@aliofye'), { recursive: true });
  mkdirSync(join(ROOT, 'node_modules/.bin'));
  symlinkSync(import.meta.dirname, join(ROOT, 'node_modules/@aliofye/tenets'));
  symlinkSync(join(import.meta.dirname, 'cli.ts'), join(ROOT, 'node_modules/.bin/tenets'));
  writeFileSync(join(ROOT, '.env'), 'DATABASE=the-real-one\n');
  writeFileSync(
    join(ROOT, 'tenets.config.ts'),
    `import { defineTenets } from '@aliofye/tenets';
import { command } from '@aliofye/tenets/checks';

const check = command(['sh', '-c', 'echo "database: $DATABASE, home: $HOME"; exit 1']);
export default defineTenets({ packs: [], tools: { lint: false, format: false, unused: false, types: false }, tenets: [{ id: 'own/env', says: 'x', why: 'x', check }] });
`,
  );
  await runTool(['git', 'init', '-q'], ROOT);
  const { said } = await runTool(['node_modules/.bin/tenets', 'check'], ROOT);
  expect(said).toContain(`database: , home: ${process.env['HOME'] ?? ''}`);
});
