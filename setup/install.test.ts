import { beforeAll, describe, expect, it } from 'bun:test';
import { readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { home, packsTenets, run, tenets } from './tests/planting';

packsTenets();

const TSCONFIG = '{\n  // Theirs\n  "include": ["src"]\n}\n';
const UGLY = 'export function AspectRatio() { return null }\n';

describe('tenets add', () => {
  const project = join(home, 'theirs');

  /** What `tenets add` said. Each test has the project as it left it, whichever comes first. */
  const added = { said: '' };
  const files = { before: [''], after: [''] };

  beforeAll(async () => {
    await run(home, 'mkdir', '-p', 'theirs/src');
    writeFileSync(join(project, 'package.json'), '{ "name": "theirs", "type": "module", "scripts": { "check": "their own" } }\n');
    writeFileSync(join(project, 'tsconfig.json'), TSCONFIG);
    writeFileSync(join(project, '.gitignore'), 'node_modules\n');
    writeFileSync(join(project, 'AGENTS.md'), '# Theirs\n');
    writeFileSync(join(project, 'src/one.ts'), "import { two } from './two';\n\nexport const one = (): number => two();\n");
    writeFileSync(join(project, 'src/two.ts'), "import { one } from './one';\n\nexport const two = (): number => one();\n");
    writeFileSync(join(project, '.prettierrc.json'), '{ "singleQuote": false }\n');
    writeFileSync(join(project, 'src/Bad_one.ts'), 'export let count: any = 1;\nsave().catch(() => {});\n');
    // It uses shadcn and Drizzle, whose files stay as they are.
    writeFileSync(join(project, 'components.json'), '{ "aliases": { "ui": "@/components/ui" } }\n');
    writeFileSync(join(project, 'drizzle.config.json'), '{ "dialect": "sqlite", "out": "./db" }\n');
    await run(project, 'mkdir', '-p', 'src/components/ui', 'db');
    writeFileSync(join(project, 'src/components/ui/aspect-ratio.tsx'), UGLY);
    writeFileSync(join(project, 'db/snapshot.json'), '{"a":\n1}');
    files.before = readdirSync(project);
    const { said } = await tenets(project, 'add', 'style');
    added.said = said;
    files.after = readdirSync(project);
  });

  it("leaves a project's own files and settings as they are", async () => {
    const fromTenets = ['.agents', '.claude', '.git', '.githooks', 'CLAUDE.md', 'bun.lock', 'node_modules', 'tenets.config.ts'];
    expect(files.after.filter((name) => !files.before.includes(name)).toSorted()).toEqual(fromTenets.toSorted());
    expect(readFileSync(join(project, 'tsconfig.json'), 'utf8')).toBe(TSCONFIG);
    expect(readFileSync(join(project, '.gitignore'), 'utf8')).toBe('node_modules\n');
    expect(readFileSync(join(project, 'package.json'), 'utf8')).toContain('"check": "their own"');
    expect(readFileSync(join(project, 'AGENTS.md'), 'utf8')).toMatch(/^# Theirs\n[^]*\.tenets\/guide\/architecture\.md/);
    expect(await run(project, 'node_modules/.bin/tenets', 'format')).toMatchObject({ said: '' });
    expect(readFileSync(join(project, 'src/components/ui/aspect-ratio.tsx'), 'utf8')).toBe(UGLY);
    expect(readFileSync(join(project, 'db/snapshot.json'), 'utf8')).toBe('{"a":\n1}');
  });

  it('finds what breaks the rules, and lets past only what a baseline holds', async () => {
    const { ok, said } = await run(project, 'node_modules/.bin/tenets', 'check', '--quick');
    expect(ok).toBe(false);
    for (const id of [
      'style/filename-case',
      'architecture/no-swallowed-errors',
      'typescript/type-check',
      'typescript/no-explicit-any',
      'typescript/no-unused-code',
      'typescript/no-import-cycles',
    ]) {
      expect(said).toContain(`✗ ${id}`);
    }
    expect(said).not.toContain('aspect-ratio');
    const own = async (...args: string[]) => run(project, 'node_modules/.bin/tenets', ...args);
    expect(await own('baseline')).toMatchObject({ said: expect.stringMatching(/lets \d+ old breaks past/) as string });
    expect(await own('check', '--quick')).toMatchObject({ ok: true });
    writeFileSync(join(project, 'src/three.ts'), 'export let three = 3;\n');
    expect(await own('check', '--quick')).toMatchObject({ said: expect.stringContaining('src/three.ts:1') as string });
  });

  it('lays out the config an update changed, and leaves unfinished work alone', async () => {
    const [config, unfinished] = [join(project, 'tenets.config.ts'), join(project, 'src/unfinished.ts')];
    const text = readFileSync(config, 'utf8');
    writeFileSync(
      config,
      text.replace(
        'packs:',
        "rules: {  'library/changelog': { severity: 'off', reason: 'x' }, 'style/filename-case': { severity: 'off', reason: 'ours' } },\n  packs:",
      ),
    );
    writeFileSync(unfinished, 'export   const half = {');
    try {
      const { ok, said } = await run(project, 'node_modules/.bin/tenets', 'link');
      expect([ok, said.trim()]).toEqual([true, 'Changed: tenets.config.ts']);
      expect(readFileSync(config, 'utf8')).toContain('  rules: { "style/filename-case": { severity: "off", reason: "ours" } },\n');
      expect(readFileSync(unfinished, 'utf8')).toBe('export   const half = {');
    } finally {
      writeFileSync(config, text);
      rmSync(unfinished);
    }
  });

  it('says how to make a part the project takes on later', async () => {
    expect(await tenets(project, 'add', 'server')).toMatchObject({ said: expect.stringContaining('bunx tenets setup server') as string });
    const { said } = await run(project, 'node_modules/.bin/tenets', 'setup', 'server');
    expect(said).toContain('# Setting up: server');
    expect(said).not.toContain('# Setting up: architecture');
    expect(readFileSync(join(project, 'tenets.config.ts'), 'utf8')).toContain('packs: [server(), style(), drizzle(), shadcn()]');
  });
});
