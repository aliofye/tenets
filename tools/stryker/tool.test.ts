import { afterAll, describe, expect, it } from 'bun:test';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { changeOf } from '../../engine/change';
import { projectOf } from '../../engine/project';
import { diskOf } from '../../engine/repo';
import type { Files, Finding } from '../../engine/types';
import { testing } from '../../packs';
import { strykerWithin } from './tool';

const HOME = realpathSync(mkdtempSync(join(tmpdir(), 'tenets-stryker-')));
afterAll(() => {
  rmSync(HOME, { recursive: true, force: true });
});

const PACKAGE = { 'package.json': '{ "name": "fees", "type": "module" }\n', '.gitignore': 'node_modules\n' };

const write = (root: string, files: Files) => {
  for (const [name, text] of Object.entries(files)) {
    mkdirSync(dirname(join(root, name)), { recursive: true });
    writeFileSync(join(root, name), text);
  }
};

/** What the review says of the files that changed since a commit with the others. */
const reviewed = async (
  before: Files,
  change: Files,
  { seconds = 60, folder = '.', links = {} }: { seconds?: number; folder?: string; links?: Files } = {},
) => {
  const root = mkdtempSync(join(HOME, 'project-'));
  const git = (...args: string[]) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', ...args], { cwd: root, stdio: 'pipe' });
  write(root, { ...PACKAGE, ...before });
  git('init', '-q');
  git('add', '.');
  git('commit', '-qm', 'one');
  write(root, change);
  for (const [name, to] of Object.entries(links)) {
    mkdirSync(dirname(join(root, name)), { recursive: true });
    symlinkSync(to, join(root, name));
  }
  const own = join(root, folder);
  const changed = changeOf(own);
  const config = { packs: [testing()], tools: { mutation: strykerWithin({ seconds, workers: 2 }) } };
  return projectOf(diskOf(own), config, [], { ...(changed && { changed }) }).repo.ask('mutation');
};

const places = (found: Finding[]) => found.map(({ file = '', line = 0 }) => `${file}:${line}`);
const testOf = (body: string, imports = '') => `import { expect, it } from 'bun:test';\n${imports}\nit('works', async () => {\n${body}\n});\n`;

describe.concurrent('a review', () => {
  it('names each bug in the change that no test notices, and none in the code from before', async () => {
    const isFree = 'export const isFree = (total: number): boolean => total > 50;\n';
    const found = await reviewed(
      { 'price.ts': isFree },
      {
        'price.ts': `${isFree}\nexport const isLarge = (count: number): boolean => count >= 10;\n`,
        "$it's.test.ts": testOf('expect(isLarge(20)).toBe(true);\nexpect(isLarge(1)).toBe(false);', "import { isLarge } from './price';"),
      },
    );
    expect(found).toEqual([{ file: 'price.ts', line: 3, says: 'no test failed with `count > 10` instead of `count >= 10`' }]);
  }, 60_000);

  it('breaks a file named as a pattern, and one another package of the workspace is tested with', async () => {
    const found = await reviewed(
      { 'packages/app/package.json': '{ "name": "app", "type": "module" }\n', 'packages/app/[id]/old.ts': '' },
      {
        'packages/app/[id]/p.ts': 'export const isBig = (count: number): boolean => count >= 10;\n',
        'packages/app/lib/double.ts': 'export const double = (count: number): number => count * 2;\n',
        'packages/app/a.test.ts': testOf(
          'expect(isBig(20)).toBe(true);\nexpect(isBig(1)).toBe(false);\nexpect(double(3)).toBe(6);',
          "import { isBig } from './[id]/p';\nimport { double } from 'lib/double';",
        ),
      },
      { folder: 'packages/app', links: { 'node_modules/lib': '../packages/app/lib', 'packages/app/skills': 'lib' } },
    );
    expect(places(found)).toEqual(['[id]/p.ts:1']);
  }, 60_000);

  it('does not take two tests that want the same port for a bug that was noticed', async () => {
    const found = await reviewed(
      {},
      {
        'port.ts': 'export const PORT = 48_213;\n\nexport const isSpare = (count: number): boolean => count > 3;\n',
        'port.test.ts': testOf(
          'const server = Bun.serve({ port: PORT, fetch: () => new Response() });\nawait Bun.sleep(300);\nexpect(server.port).toBe(PORT);\nawait server.stop(true);',
          "import { PORT } from './port';",
        ),
      },
    );
    expect(places(found)).toEqual(['port.ts:3']);
  }, 60_000);

  it('stops in time, and says that it saw only a part', async () => {
    const loops = Array.from(
      { length: 150 },
      (_, n) => `export const sum${n} = (to: number): number => {\n  let all = 0;\n  for (let i = 0; i < to; i++) all += i;\n  return all;\n};\n`,
    );
    const start = performance.now();
    const calls = Array.from({ length: 150 }, (_, n) => `expect(sums.sum${n}(4)).toBe(6);`).join('\n');
    const found = await reviewed({}, { 'sums.ts': loops.join('\n'), 'sums.test.ts': testOf(calls, "import * as sums from './sums';") }, { seconds: 4 });
    expect(performance.now() - start).toBeLessThan(12_000);
    expect(found.at(-1)?.says).toMatch(/^there was time for \d+ bugs, in only a part of the change$/);
  }, 60_000);

  it('names the code no test imports, and asks for no test of types', async () => {
    const found = await reviewed(
      {},
      { 'types.ts': 'export type Price = { total: number };\n', 'price.ts': 'export const same = <T>(value: unknown): T => <T>value;\n' },
    );
    expect(found).toEqual([{ file: 'price.ts', says: 'no test imports it' }]);
  }, 60_000);
});
