import { afterAll, expect, it, setDefaultTimeout } from 'bun:test';
import { mkdirSync, mkdtempSync, readdirSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { runTool } from './engine/runTool';

// Each starts Tenets anew, which a busy computer keeps waiting.
setDefaultTimeout(30_000);

const ROOT = realpathSync(mkdtempSync(join(tmpdir(), 'tenets-cli-')));
afterAll(() => {
  rmSync(ROOT, { recursive: true, force: true });
});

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
  expect(said).toContain(`database: , home: ${process.env.HOME ?? ''}`);
});

/** What a command says and leaves behind, in a repo that holds one file of Tenets'. */
const tried = async (...args: string[]) => {
  const root = mkdtempSync(join(ROOT, 'asked-'));
  writeFileSync(join(root, 'tenets.baseline.json'), '{}\n');
  await runTool(['git', 'init', '-q'], root);
  const { ok, said } = await runTool(['bun', join(import.meta.dirname, 'cli.ts'), ...args], root);
  return { ok, said, files: readdirSync(root).toSorted() };
};
const UNTOUCHED = ['.git', 'tenets.baseline.json'];

it.each(['update --help', 'update -h', 'remove --force --help', 'new app --help', '--help'])(
  'only says what there is when asked for help: %s',
  async (asked) => {
    const { ok, said, files } = await tried(...asked.split(' '));
    expect({ ok, files }).toEqual({ ok: true, files: UNTOUCHED });
    expect(said).toContain('tenets update  ');
  },
);

it('does nothing when it is given an option it does not know', async () => {
  const update = await tried('update', '--dry-run');
  expect(update).toMatchObject({ ok: false, files: UNTOUCHED });
  expect(update.said).toContain('tenets update has no option --dry-run');
  const remove = await tried('remove', '--force', '--quick');
  expect(remove).toMatchObject({ ok: false, files: UNTOUCHED });
  expect(remove.said).toContain('tenets remove has no option --quick. It has --force');
});

it('stops at a command it does not know, so a typo in CI is no pass', async () => {
  const { ok, said, files } = await tried('chekc');
  expect({ ok, files }).toEqual({ ok: false, files: UNTOUCHED });
  expect(said).toContain('There is no `tenets chekc`');
});

it.each(['help', ''])('says what there is when asked for it by name, or for nothing: "%s"', async (asked) => {
  const { ok, said } = await tried(...asked.split(' ').filter(Boolean));
  expect({ ok, isHelp: said.includes('tenets update  ') }).toEqual({ ok: true, isHelp: true });
});

it.each(['--version', '-v'])('says which version it is: %s', async (asked) => {
  const { default: about } = await import('./package.json');
  expect(await tried(asked)).toMatchObject({ ok: true, said: about.version });
});

it('prints what the changelog says of a version, and fails when that is nothing', async () => {
  const changelog = async (version: string) => runTool([join(import.meta.dirname, 'cli.ts'), 'changelog', version], import.meta.dirname);
  expect(await changelog('v0.15.1')).toMatchObject({ ok: true, said: expect.stringMatching(/^### Fixed/) as string });
  expect(await changelog('0.0.9')).toMatchObject({ ok: false, said: expect.stringContaining('No changelog here has a section for 0.0.9') as string });
});
