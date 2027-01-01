import { beforeAll, describe, expect, it } from 'bun:test';
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { home, packsTenets, run, tenets } from './tests/planting';

packsTenets();

const UGLY = 'export function AspectRatio() { return null }\n';

describe('tenets add', () => {
  const project = join(home, 'theirs');

  /** What `tenets add` said. Each test has the project as it left it, whichever comes first. */
  const added = { said: '' };

  beforeAll(async () => {
    await run(home, 'mkdir', '-p', 'theirs/src');
    writeFileSync(join(project, 'package.json'), '{ "name": "theirs", "type": "module", "scripts": { "check": "their own" } }\n');
    writeFileSync(join(project, 'tsconfig.json'), '{\n  // Theirs\n  "include": ["src"]\n}\n');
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
    added.said = (await tenets(project, 'add', 'style')).said;
  });

  it("keeps a project's own files, and has its settings use Tenets'", async () => {
    expect(added.said).toContain("Now use Tenets' settings under their own: tsconfig.json");
    expect(readFileSync(join(project, 'tsconfig.json'), 'utf8')).toContain('// Theirs');
    expect(readFileSync(join(project, '.gitignore'), 'utf8')).toBe('node_modules\n');
    expect(readFileSync(join(project, 'package.json'), 'utf8')).toContain('"check": "their own"');
    expect(readFileSync(join(project, 'AGENTS.md'), 'utf8')).toMatch(/^# Theirs\n[^]*\.tenets\/guide\/architecture\.md/);
    // A second formatter config would stop the formatter.
    expect(existsSync(join(project, 'bunfig.toml'))).toBe(false);
    expect((await run(project, 'node_modules/.bin/tenets', 'format')).said).toBe('');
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
    ])
      expect(said).toContain(`✗ ${id}`);
    expect(said).not.toContain('aspect-ratio');
    const own = (...args: string[]) => run(project, 'node_modules/.bin/tenets', ...args);
    expect((await own('baseline')).said).toMatch(/lets \d+ old breaks past/);
    expect((await own('check', '--quick')).ok).toBe(true);
    writeFileSync(join(project, 'src/three.ts'), 'export let three = 3;\n');
    expect((await own('check', '--quick')).said).toContain('src/three.ts:1');
  });

  it('lays out the settings a link changed, and leaves unfinished work alone', async () => {
    const [settings, unfinished] = [join(project, 'knip.jsonc'), join(project, 'src/unfinished.ts')];
    const before = readFileSync(settings, 'utf8');
    writeFileSync(settings, '{"entry": [ "src/one.ts" ],\n      "ignore": [ ]}\n');
    writeFileSync(unfinished, 'export   const half = {');
    try {
      const { ok, said } = await run(project, 'node_modules/.bin/tenets', 'link');
      expect([ok, said.trim()]).toEqual([true, 'Changed: knip.jsonc']);
      expect(readFileSync(settings, 'utf8')).toMatch(/^\{\n  "entry": \["src\/one\.ts", "/);
      expect(readFileSync(unfinished, 'utf8')).toBe('export   const half = {');
    } finally {
      writeFileSync(settings, before);
      rmSync(unfinished);
    }
  });

  it('says how to make a part the project takes on later', async () => {
    expect((await tenets(project, 'add', 'server')).said).toContain('bunx tenets setup server');
    const { said } = await run(project, 'node_modules/.bin/tenets', 'setup', 'server');
    expect(said).toContain('# Setting up: server');
    expect(said).not.toContain('# Setting up: architecture');
    expect(readFileSync(join(project, 'tenets.config.ts'), 'utf8')).toContain('packs: [server(), style(), drizzle(), shadcn()]');
  });
});
