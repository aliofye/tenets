import { afterAll, expect, it, setDefaultTimeout } from 'bun:test';
import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { changeOf } from '../../engine/change';
import { projectOf } from '../../engine/project';
import { diskOf } from '../../engine/repo';
import { runTool } from '../../engine/runTool';
import { testing } from '../../packs';

const ROOT = realpathSync(mkdtempSync(join(tmpdir(), 'tenets-vitest-')));
afterAll(() => {
  rmSync(ROOT, { recursive: true, force: true });
});
// It installs the real one, which takes the network the first time.
setDefaultTimeout(120_000);

const FILES = {
  'package.json': '{ "name": "theirs", "type": "module" }\n',
  '.gitignore': 'node_modules\n',
  'setup.ts': "process.env.GREETING = 'hello';\n",
  'vitest.config.ts': "import { defineConfig } from 'vitest/config';\n\nexport default defineConfig({ test: { setupFiles: ['setup.ts'] } });\n",
  'one.ts': 'export const isLarge = (count: number): boolean => count >= 10;\n',
  'one.test.ts':
    "import { expect, it } from 'vitest';\nimport { isLarge } from './one';\n\nit('is large', () => expect([isLarge(20), isLarge(1)]).toEqual([true, false]));\n",
  'two.test.ts': "import { expect, it } from 'vitest';\n\nit('greets', () => expect(process.env.GREETING).toBe('hi'));\n",
};

it('runs the tests of a project that has Vitest with it: all, those of a change, and against bugs', async () => {
  mkdirSync(ROOT, { recursive: true });
  for (const [name, text] of Object.entries(FILES)) {
    writeFileSync(join(ROOT, name), text);
  }
  const installed = await runTool(['bun', 'add', '-d', 'vitest@4'], ROOT);
  expect(installed.ok).toBe(true);
  const git = async (...args: string[]) => runTool(['git', '-c', 'user.name=t', '-c', 'user.email=t@example.com', ...args], ROOT);
  await git('init', '-q');
  await git('add', '.');
  await git('commit', '-qm', 'one');
  const ask = (asked: Parameters<typeof projectOf>[3] = {}) => projectOf(diskOf(ROOT), { packs: [testing()] }, [], asked).repo;

  const all = await ask().ask('test');
  expect(all.map(({ says }) => says).join('\n')).toMatch(/two\.test\.ts[^]*1 failed/);

  writeFileSync(join(ROOT, 'one.ts'), 'export const isLarge = (count: number): boolean => count > 9;\n');
  expect(await ask({ onlyAffected: true }).ask('test')).toEqual([]);

  const changed = changeOf(ROOT);
  const unnoticed = await ask({ ...(changed && { changed }) }).ask('mutation');
  expect(unnoticed).toEqual([{ file: 'one.ts', line: 1, says: 'no test failed with `count >= 9` instead of `count > 9`' }]);
});
