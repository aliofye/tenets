import { beforeAll, describe, expect, it, setDefaultTimeout } from 'bun:test';
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// Plants real projects, packages and all, so it needs the network the first time.
const PACKAGE = join(import.meta.dirname, '..');
const home = realpathSync(mkdtempSync(join(tmpdir(), 'tenets-')));
const packed = join(home, `tenets-${process.pid}.tgz`);

const run = (cwd: string, ...[command = '', ...args]: string[]): Promise<{ ok: boolean; said: string }> =>
  new Promise((resolve) => {
    const child = spawn(command, args, { cwd, env: { ...process.env, TENETS_FROM: packed }, stdio: ['ignore', 'pipe', 'pipe'] });
    const said: Buffer[] = [];
    for (const stream of [child.stdout, child.stderr]) stream.on('data', (part: Buffer) => said.push(part));
    child.on('error', (error) => resolve({ ok: false, said: error.message }));
    child.on('close', (code) => resolve({ ok: code === 0, said: Buffer.concat(said).toString() }));
  });
const tenets = (cwd: string, ...args: string[]) => run(cwd, 'bun', join(PACKAGE, 'cli.ts'), ...args);

setDefaultTimeout(120_000);
beforeAll(async () => {
  const { ok, said } = await run(PACKAGE, 'bun', 'pm', 'pack', '--filename', packed);
  if (!ok) throw new Error(said);
});

describe.concurrent('tenets new', () => {
  it.each(['', 'react-web style', 'react-native', 'react-web hono style'])('starts a project with "%s" that every tenet holds for', async (packs) => {
    const stack = packs.split(' ').filter(Boolean);
    const name = stack.join('-and-') || 'plain';
    const project = join(home, name);
    expect((await tenets(home, 'new', name, ...stack)).said).toContain('has its tenets and checks');
    expect(readFileSync(join(project, '.claude/skills/architect/SKILL.md'), 'utf8')).toContain('name: architect');
    expect((await run(project, 'node_modules/.bin/tenets', 'check')).said).toMatch(/All \d+ checked tenets hold/);
    // The hooks run too: one lets this commit through, and one stops the next.
    await run(project, 'git', 'add', '-A');
    const commit = (subject: string) =>
      run(project, 'git', '-c', 'user.name=Tenets', '-c', 'user.email=tenets@example.com', 'commit', '--allow-empty', '-m', subject);
    expect(await commit('chore: Start the project')).toMatchObject({ ok: true });
    expect(await commit('Started')).toMatchObject({ ok: false });
  });
});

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

  it('says how to make a part the project takes on later', async () => {
    expect((await tenets(project, 'add', 'server')).said).toContain('bunx tenets setup server');
    const { said } = await run(project, 'node_modules/.bin/tenets', 'setup', 'server');
    expect(said).toContain('# Setting up: server');
    expect(said).not.toContain('# Setting up: architecture');
    expect(readFileSync(join(project, 'tenets.config.ts'), 'utf8')).toContain('packs: [server(), style(), drizzle(), shadcn()]');
  });
});
