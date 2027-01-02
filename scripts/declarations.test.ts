import { expect, it, setDefaultTimeout } from 'bun:test';
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { runTool } from '../engine/runTool';
import { declarations } from './declarations';

// The compiler reads all the code, which a busy computer keeps waiting.
setDefaultTimeout(30_000);

const root = join(import.meta.dirname, '..');

it('has the types of the code as it is now: `bun run types` writes them', async () => {
  const folder = join(root, 'types');
  const files = readdirSync(folder, { recursive: true, encoding: 'utf8' }).filter((file) => file.endsWith('.d.ts'));
  expect(Object.fromEntries(files.map((file) => [file, readFileSync(join(folder, file), 'utf8')]))).toEqual(await declarations(root));
});

it('checks in a project with none of the types of Node or Bun, by stricter settings than its own', async () => {
  const project = mkdtempSync(join(tmpdir(), 'tenets-typed-'));
  try {
    const own = join(project, 'node_modules/@aliofye/tenets');
    mkdirSync(own, { recursive: true });
    for (const name of ['package.json', 'index.ts', 'types', 'engine', 'checks', 'packs', 'tools', 'setup']) {
      symlinkSync(join(root, name), join(own, name));
    }
    const settings = {
      strict: true,
      noPropertyAccessFromIndexSignature: true,
      exactOptionalPropertyTypes: true,
      noUnusedParameters: true,
      skipLibCheck: false,
    };
    const compilerOptions = { ...settings, preserveSymlinks: true, module: 'Preserve', lib: ['ES2023', 'DOM'], types: [], noEmit: true };
    writeFileSync(join(project, 'tsconfig.json'), JSON.stringify({ compilerOptions }));
    const config =
      "import { defineTenets } from '@aliofye/tenets';\nimport { lines } from '@aliofye/tenets/checks';\nimport { testing } from '@aliofye/tenets/packs';\n";
    writeFileSync(
      join(project, 'tenets.config.ts'),
      `${config}\nexport const check = lines;\nexport default defineTenets({ packs: [testing({ maxSeconds: 'x' })] });\n`,
    );
    const { said } = await runTool(['bun', 'check', '--no-script', '--no-pretty', '--all'], project);
    expect(said.match(/^\S+: error TS\d+/gm)).toEqual(['tenets.config.ts(6,49): error TS2322']);
  } finally {
    rmSync(project, { recursive: true, force: true });
  }
});
