import { afterAll, expect, it } from 'bun:test';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fieldsIn } from '../engine/json';
import { run } from './install';
import { migrate } from './migrate';

const roots: string[] = [];
afterAll(() => {
  for (const root of roots) rmSync(root, { recursive: true, force: true });
});

/** A project whose last commit uses this version of Tenets. */
const projectAt = (version: string) => {
  const root = mkdtempSync(join(tmpdir(), 'migrate-'));
  roots.push(root);
  const write = (file: string, text: string) => writeFileSync(join(root, file), text);
  const packageAt = (tag: string) =>
    JSON.stringify({ scripts: { perf: 'tenets perf', own: 'tenets perf && ours' }, devDependencies: { '@aliofye/tenets': `github:aliofye/tenets#v${tag}` } });
  write('package.json', packageAt(version));
  write(
    'tenets.config.ts',
    "import { electrobun, hono } from '@aliofye/tenets/packs';\n\nexport default defineTenets({\n  packs: [hono(), electrobun()],\n  rules: { 'architecture/shared-code-imports-no-app': { severity: 'off', reason: 'ours' } },\n});\n",
  );
  write('tenets.baseline.json', '{ "architecture/shared-code-imports-no-app": { "shared/a.ts": 1 } }\n');
  run(['git', 'init', '-q'], root);
  run(['git', 'add', '-A'], root);
  run(['git', '-c', 'user.name=Tenets', '-c', 'user.email=tenets@example.com', 'commit', '-qm', 'first'], root);
  write('package.json', packageAt('99.0.0'));
  return { root, read: (file: string) => readFileSync(join(root, file), 'utf8') };
};

it('brings the settings of an old version up to this one, once', () => {
  const { root, read } = projectAt('0.9.0');
  expect(migrate(root)).toEqual(['tenets.config.ts', 'tenets.baseline.json', 'package.json']);
  expect(read('tenets.config.ts')).toMatch(/packs: \[structure\(\), hono\(\),? ?\]/);
  expect(read('tenets.config.ts')).toContain("'structure/shared-code-imports-no-app': { severity: 'off', reason: 'ours' }");
  expect(read('tenets.config.ts')).not.toContain('electrobun');
  expect(read('tenets.baseline.json')).toContain('"structure/shared-code-imports-no-app"');
  expect(JSON.parse(read('package.json'))).toMatchObject({ scripts: { own: 'tenets perf && ours' } });
  expect(read('package.json')).not.toContain('"perf"');
  expect(Object.keys(fieldsIn(read('package.json')))).toEqual(['scripts', 'devDependencies']);
  expect(migrate(root)).toEqual([]);
});

it('leaves out for good what the project takes back out, until the update starts again', () => {
  const { root, read } = projectAt('0.9.0');
  const before = read('tenets.config.ts');
  migrate(root);
  const without = read('tenets.config.ts').replace('structure(), ', '').replace(', structure', '');
  writeFileSync(join(root, 'tenets.config.ts'), without);
  expect(migrate(root)).toEqual([]);
  expect(read('tenets.config.ts')).toBe(without);
  writeFileSync(join(root, 'tenets.config.ts'), before);
  expect(migrate(root)).toEqual(['tenets.config.ts']);
  expect(read('tenets.config.ts')).toContain('structure()');
});

it('takes out what is gone wherever a project comes from, and adds nothing to one that was past those versions', () => {
  const { root, read } = projectAt('0.11.0');
  migrate(root);
  expect(read('tenets.config.ts')).not.toContain('electrobun');
  expect(read('tenets.config.ts')).not.toContain('structure()');
});

it('takes out what was let past a check that is gone, and has an install go on without Tenets', () => {
  const { root, read } = projectAt('0.12.0');
  mkdirSync(join(root, '.husky'));
  writeFileSync(join(root, 'package.json'), '{ "scripts": { "prepare": "tenets link" } }\n');
  const rule = (said: string) => `export default { packs: [], rules: { 'performance/performance-budget': { ${said} } } };\n`;
  writeFileSync(join(root, 'tenets.config.ts'), rule("severity: 'off', reason: 'ours', ignores: { 'web/main.ts': 'small' }"));
  expect(migrate(root)).toEqual(['tenets.config.ts', 'tenets.baseline.json', 'package.json']);
  expect(read('tenets.config.ts')).toMatch(/severity: 'off', reason: 'ours',? ?\} \}/);
  expect(read('package.json')).toBe('{ "scripts": { "prepare": "tenets link || true" } }\n');
  writeFileSync(join(root, 'tenets.config.ts'), rule("ignores: { 'web/main.ts': 'small' }"));
  migrate(root);
  expect(read('tenets.config.ts')).not.toContain('performance-budget');
});
