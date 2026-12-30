import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterAll } from 'vitest';
import { runTool } from '../check';
import { copyMissing } from '../plant';
import { withNeeds } from '../project';
import type { Base } from '../types';

const PACKAGE = join(import.meta.dirname, '../..');
/** Holds every project a test file makes, and goes when its tests are done. */
const HOME = mkdtempSync(join(tmpdir(), 'tenets-samples-'));
afterAll(() => rmSync(HOME, { recursive: true, force: true }));

const TSCONFIG = {
  compilerOptions: {
    target: 'ES2023',
    lib: ['ES2023', 'DOM'],
    module: 'Preserve',
    moduleResolution: 'Bundler',
    allowSyntheticDefaultImports: true,
    jsx: 'react-jsx',
    types: ['node'],
    noEmit: true,
  },
};

/** The text of every file, by its path. */
type Files = Record<string, string>;

/** The samples of a part of the stack: code with something wrong in each line that ends in `// ✗`, and nothing in the rest. */
const samplesIn = ({ folder }: Base): Files => {
  const from = join(folder, 'samples');
  if (!existsSync(from)) return {};
  const names = readdirSync(from, { recursive: true, encoding: 'utf8' }).filter((name) => name.endsWith('.txt'));
  return Object.fromEntries(names.map((name) => [name.replace(/\.txt$/, ''), readFileSync(join(from, name), 'utf8')]));
};

/** The samples of a part and all it builds on. */
export const samplesOf = (stack: Base[]): Files => Object.assign({}, ...stack.map(samplesIn));

/** A project that holds these files, set up for this stack as `tenets add` would, without installing a thing. */
export const projectWith = (files: Files, stack: Base[]): string => {
  const root = realpathSync(mkdtempSync(join(HOME, 'project-')));
  mkdirSync(join(root, 'node_modules/@aliofye'), { recursive: true });
  symlinkSync(PACKAGE, join(root, 'node_modules/@aliofye/tenets'));
  for (const name of ['vitest', '@types', '.bin']) symlinkSync(join(PACKAGE, 'node_modules', name), join(root, 'node_modules', name));
  const all = {
    '.gitignore': 'node_modules\n',
    'package.json': '{ "name": "samples", "type": "module" }\n',
    'tsconfig.json': JSON.stringify(TSCONFIG),
    ...files,
  };
  for (const [name, text] of Object.entries(all)) {
    mkdirSync(dirname(join(root, name)), { recursive: true });
    writeFileSync(join(root, name), text);
  }
  for (const base of stack) {
    if (base.job) copyMissing(join(base.folder, 'files'), root, base.alsoCalled);
    base.configure?.(root, stack);
  }
  return root;
};

/** Runs the check that does a job, whichever tool that is now. */
export const runJob = async (job: string, root: string, asked: Base): Promise<{ ok: boolean; said: string }> => {
  const stack = withNeeds([asked]);
  const guards = stack.filter((base) => base.job === job).flatMap((base) => base.guards?.({ config: { stack: [] }, stack }) ?? []);
  const [guard, ...others] = guards;
  if (!guard || others.length > 0 || !('command' in guard)) throw new Error(`One tool should do ${job}, with one command`);
  return runTool(guard.command, root);
};
