import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';

// Plants real projects, packages and all, so it needs the network the first time.
const PACKAGE = join(import.meta.dirname, '..');
const home = realpathSync(mkdtempSync(join(tmpdir(), 'tenets-')));
const packed = join(home, `tenets-${process.pid}.tgz`);

const run = (cwd: string, ...[command = '', ...args]: string[]) => {
  const { status, stdout, stderr } = spawnSync(command, args, { cwd, encoding: 'utf8', env: { ...process.env, TENETS_FROM: packed } });
  return { ok: status === 0, said: `${stdout}${stderr}` };
};
const tenets = (cwd: string, ...args: string[]) => run(cwd, 'bun', join(PACKAGE, 'cli.ts'), ...args);

beforeAll(() => {
  const { ok, said } = run(PACKAGE, 'bun', 'pm', 'pack', '--filename', packed);
  if (!ok) throw new Error(said);
});

describe.concurrent('tenets new', () => {
  it.each([['typescript'], ['react-web'], ['react-native'], ['bun'], ['react-web', 'hono']])(
    'starts a project with %s %s that every check holds for',
    (...stack) => {
      const name = stack.join('-and-');
      const project = join(home, name);
      expect(tenets(home, 'new', name, ...stack).said).toContain('has its rules and checks');
      expect(readFileSync(join(project, '.claude/skills/architect/SKILL.md'), 'utf8')).toContain('name: architect');
      expect(run(project, 'node_modules/.bin/tenets', 'check').said).toContain('checks hold');
      // The hooks run too: one lets this commit through, and one stops the next.
      run(project, 'git', 'add', '-A');
      const commit = (subject: string) =>
        run(project, 'git', '-c', 'user.name=Tenets', '-c', 'user.email=tenets@example.com', 'commit', '--allow-empty', '-m', subject);
      expect(commit('chore: Start the project')).toMatchObject({ ok: true });
      expect(commit('Started')).toMatchObject({ ok: false });
    },
  );
}, 120_000);

const UGLY = 'export function AspectRatio() { return null }\n';

describe('tenets add', () => {
  const project = join(home, 'theirs');

  it("keeps a project's own files, and has its settings use Tenets'", () => {
    run(home, 'mkdir', '-p', 'theirs/src');
    writeFileSync(join(project, 'package.json'), '{ "name": "theirs", "type": "module", "scripts": { "check": "their own" } }\n');
    writeFileSync(join(project, 'tsconfig.json'), '{\n  // Theirs\n  "include": ["src"]\n}\n');
    writeFileSync(join(project, '.gitignore'), 'node_modules\n');
    writeFileSync(join(project, 'AGENTS.md'), '# Theirs\n');
    writeFileSync(join(project, 'src/one.ts'), "import { two } from './two';\n\nexport const one = (): number => two();\n");
    writeFileSync(join(project, 'src/two.ts'), "import { one } from './one';\n\nexport const two = (): number => one();\n");
    writeFileSync(join(project, '.oxfmtrc.json'), '{ "singleQuote": false }\n');
    writeFileSync(join(project, 'src/Bad_one.ts'), 'export let count: any = 1;\nsave().catch(() => {});\n');
    // It uses shadcn and Drizzle, whose files stay as they are.
    writeFileSync(join(project, 'components.json'), '{ "aliases": { "ui": "@/components/ui" } }\n');
    writeFileSync(join(project, 'drizzle.config.json'), '{ "dialect": "sqlite", "out": "./db" }\n');
    run(project, 'mkdir', '-p', 'src/components/ui', 'db');
    writeFileSync(join(project, 'src/components/ui/aspect-ratio.tsx'), UGLY);
    writeFileSync(join(project, 'db/snapshot.json'), '{"a":\n1}');
    expect(tenets(project, 'add', 'typescript').said).toContain("Now use Tenets' settings under their own: tsconfig.json");
    expect(readFileSync(join(project, 'tsconfig.json'), 'utf8')).toContain('// Theirs');
    expect(readFileSync(join(project, '.gitignore'), 'utf8')).toBe('node_modules\n');
    expect(readFileSync(join(project, 'package.json'), 'utf8')).toContain('"check": "their own"');
    expect(readFileSync(join(project, 'AGENTS.md'), 'utf8')).toMatch(/^# Theirs\n[^]*stack\/architecture\/guide\.md/);
    // A second formatter config would stop the formatter.
    expect(existsSync(join(project, 'oxfmt.config.ts'))).toBe(false);
    expect(run(project, 'node_modules/.bin/tenets', 'format').said).toBe('');
    expect(readFileSync(join(project, 'src/components/ui/aspect-ratio.tsx'), 'utf8')).toBe(UGLY);
    expect(readFileSync(join(project, 'db/snapshot.json'), 'utf8')).toBe('{"a":\n1}');
  }, 60_000);

  it('finds what breaks the rules', () => {
    const { ok, said } = run(project, 'node_modules/.bin/tenets', 'check', '--quick');
    expect(ok).toBe(false);
    for (const guard of ['File names', 'Dropped errors', 'Types', 'Lint', 'Unused code']) expect(said).toContain(`✗ ${guard}`);
    expect(said).toContain('import(no-cycle)');
    expect(said).not.toContain('aspect-ratio');
  }, 30_000);

  it('says how to make a part the project takes on later', () => {
    expect(tenets(project, 'add', 'bun').said).toContain('bunx tenets setup bun');
    const { said } = run(project, 'node_modules/.bin/tenets', 'setup', 'bun');
    expect(said).toContain('# Setting up: bun');
    expect(said).not.toContain('# Setting up: architecture');
    expect(readFileSync(join(project, 'tenets.config.ts'), 'utf8')).toContain('stack: ["typescript", "shadcn", "drizzle", "bun"]');
  }, 60_000);
});
