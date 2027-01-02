import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { runTool } from '../engine/runTool';

/** What a project may import, as `exports` in package.json says. */
const ENTRIES = ['index', 'checks/index', 'packs/index', 'tools/index'];

/** The declarations these lead to. What they don't name is nobody's business but Tenets'. */
const reachedFrom = (names: string[], all: Record<string, string>): Record<string, string> => {
  const found = new Map<string, string>();
  const follow = (name: string) => {
    const text = all[name];
    if (text === undefined || found.has(name)) {
      return;
    }
    found.set(name, text);
    for (const [, path = ''] of text.matchAll(/(?:from |import\()['"](?<path>\.[^'"]+)\.js['"]/g)) {
      follow(`${join(dirname(name), path)}.d.ts`);
    }
  };
  for (const name of names) {
    follow(name);
  }
  return Object.fromEntries(found);
};

/**
 * The types of what a project imports from Tenets, by their place in `types/`. With the code itself for types, a project
 * would check that code by its own settings, and need the types of Node and Bun for it.
 */
export const declarations = async (root: string): Promise<Record<string, string>> => {
  const folder = mkdtempSync(join(tmpdir(), 'tenets-types-'));
  try {
    const entries = ENTRIES.map((name) => `${name}.ts`);
    const { ok, said } = await runTool(
      ['bun', 'build', '--dts', '--target', 'bun', '--packages', 'external', '--root', '.', '--outdir', folder, ...entries],
      root,
    );
    if (!ok) {
      throw new Error(said);
    }
    const files = readdirSync(folder, { recursive: true, encoding: 'utf8' }).filter((file) => file.endsWith('.d.ts'));
    const all = Object.fromEntries(files.map((file) => [file, readFileSync(join(folder, file), 'utf8')]));
    return reachedFrom(
      ENTRIES.map((name) => `${name}.d.ts`),
      all,
    );
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
};
