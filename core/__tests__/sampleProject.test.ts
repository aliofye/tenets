import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { STACK } from '../../stack';
import { runTool } from '../check';
import { withNeeds } from '../project';
import { projectWith, runJob, samplesOf } from './sampleProject';

// What holds any tool that does one of these jobs, today's or the next: when these pass, it catches what the last one did.

const lineOf = (files: Record<string, string>, at: string): string => {
  const [file = '', line] = at.split(':');
  return `${at} ${files[file]?.split('\n')[Number(line) - 1]?.trim() ?? ''}`;
};

/** Where each file has a line its author marked as wrong. */
const marked = (files: Record<string, string>): string[] =>
  Object.entries(files).flatMap(([file, text]) => text.split('\n').flatMap((line, index) => (line.includes('✗') ? [`${file}:${index + 1}`] : [])));

const TYPESCRIPT = STACK.filter(({ name }) => name === 'typescript');

describe.concurrent('lint', () => {
  it.each(STACK.filter(({ folder }) => existsSync(join(folder, 'samples'))))('finds each bad line of the $name samples, and no other', async (base) => {
    const stack = withNeeds([base]);
    const files = samplesOf(stack);
    const { said } = await runJob('lint', projectWith(files, stack), base);
    // Every linter can say `file:line`, whatever it says after.
    const found = [...said.matchAll(/^\s*([\w./-]+\.tsx?:\d+)(?=:)/gm)].map(([, at = '']) => at);
    const inOrder = (places: string[]) => [...new Set(places)].map((at) => lineOf(files, at)).toSorted();
    expect(inOrder(found)).toEqual(inOrder(marked(files)));
  });

  it.each(TYPESCRIPT)('finds a file that is too long', async (base) => {
    const lines = (count: number) => `export const one = 1;\n${'// One more line.\n'.repeat(count - 1)}`;
    const { said } = await runJob('lint', projectWith({ 'fits.ts': lines(399), 'long.ts': lines(402) }, withNeeds([base])), base);
    expect(said).toContain('long.ts');
    expect(said).not.toContain('fits.ts');
  });
});

describe.concurrent.each(TYPESCRIPT)('the other tools', (base) => {
  const stack = withNeeds([base]);
  const run = (job: string, files: Record<string, string>) => runJob(job, projectWith(files, stack), base);

  it('name a file that is not laid out as the rest, and lay it out', async () => {
    const tidy = "import { join } from 'node:path';\n\nexport const file = join('one', 'two');\n";
    const root = projectWith({ 'messy.ts': tidy.replaceAll("'", '"').replaceAll(';', '').replace('export', '  export') }, stack);
    const before = await runJob('formatting', root, base);
    expect(before.ok).toBe(false);
    expect(before.said).toContain('messy.ts');
    await Promise.all(stack.flatMap(({ format }) => (format ? [runTool(format, root)] : [])));
    expect(readFileSync(join(root, 'messy.ts'), 'utf8')).toBe(tidy);
    expect(await runJob('formatting', root, base)).toMatchObject({ ok: true });
  });

  it('name what nothing uses: a file, an export and a package', async () => {
    const files = {
      'package.json': '{ "name": "samples", "type": "module", "main": "main.ts", "dependencies": { "left": "1.0.0" } }\n',
      'main.ts': "import { used } from './parts';\n\nconsole.log(used);\n",
      'parts.ts': 'export const used = 1;\nexport const spare = 2;\n',
      'orphan.ts': 'export const orphan = 1;\n',
    };
    const { ok, said } = await run('unused code', files);
    expect(ok).toBe(false);
    for (const name of ['orphan.ts', 'spare', 'left']) expect(said).toContain(name);
    expect(said).not.toContain('used  ');
  });

  it('run the tests, and say when one fails', async () => {
    const testing = (result: number) => ({ 'sum.test.ts': `import { expect, it } from 'vitest';\n\nit('adds', () => expect(1 + 1).toBe(${result}));\n` });
    expect(await run('tests', {})).toMatchObject({ ok: true });
    expect(await run('tests', testing(2))).toMatchObject({ ok: true });
    expect(await run('tests', testing(3))).toMatchObject({ ok: false });
  });
});
