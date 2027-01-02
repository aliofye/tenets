import { afterAll, expect, it } from 'bun:test';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

const PACKAGE = join(import.meta.dirname, '..');
const HOME = realpathSync(mkdtempSync(join(tmpdir(), 'tenets-hooks-')));
afterAll(() => {
  rmSync(HOME, { recursive: true, force: true });
});

const FILES = {
  '.gitignore': 'node_modules\n',
  'package.json': '{ "name": "theirs", "type": "module" }\n',
  'tenets.config.ts':
    "import { defineTenets } from '@aliofye/tenets';\nimport { command } from '@aliofye/tenets/checks';\n\nexport default defineTenets({ packs: [], tools: { lint: false, format: false, unused: false, types: false }, tenets: [{ id: 'own/git', says: 'x', why: 'x', check: command(['bun', 'git.ts']) }] });\n",
  // What a test that uses git does: makes a repo of its own, and adds to it.
  'git.ts': `import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const cwd = mkdtempSync(join(${JSON.stringify(HOME)}, 'inner-'));
const git = (...args: string[]) => execFileSync('git', args, { cwd, encoding: 'utf8' });
git('init', '-q');
writeFileSync(join(cwd, 'inner.txt'), 'inner');
git('add', 'inner.txt');
if (git('ls-files').trim() !== 'inner.txt') throw new Error('this is another repo');
`,
  // The hook as Tenets 0.9.0 wrote it, which passes on what git says of the repo.
  '.githooks/pre-commit': '#!/bin/sh\nexec node_modules/.bin/tenets check --quick\n',
};

const plantIn = (root: string) => {
  mkdirSync(join(root, 'node_modules/@aliofye'), { recursive: true });
  mkdirSync(join(root, 'node_modules/.bin'));
  symlinkSync(PACKAGE, join(root, 'node_modules/@aliofye/tenets'));
  symlinkSync(join(PACKAGE, 'cli.ts'), join(root, 'node_modules/.bin/tenets'));
};

it('a commit never points the git commands of a check at the repo it is made in', () => {
  const [main, tree] = [join(HOME, 'main'), join(HOME, 'tree')];
  for (const [name, text] of Object.entries(FILES)) {
    mkdirSync(dirname(join(main, name)), { recursive: true });
    writeFileSync(join(main, name), text, { mode: name.startsWith('.githooks/') ? 0o755 : 0o644 });
  }
  const git = (cwd: string, ...args: string[]) =>
    execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', ...args], { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  git(main, 'init', '-q');
  git(main, 'add', '.');
  git(main, 'commit', '-qm', 'one');
  git(main, 'config', 'core.hooksPath', '.githooks');
  git(main, 'worktree', 'add', '-q', tree);
  // In a second worktree git names the repo itself too, and not only the list of what is added.
  for (const root of [main, tree]) {
    plantIn(root);
    writeFileSync(join(root, 'more.txt'), 'more');
    git(root, 'add', 'more.txt');
    git(root, 'commit', '-qam', 'two');
    expect(git(root, 'show', '--name-only', '--format=').trim()).toBe('more.txt');
  }
}, 30_000);
