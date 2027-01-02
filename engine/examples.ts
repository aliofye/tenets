import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { checksOf } from './check';
import { projectOf, withNeeds } from './project';
import { madeUp } from './repo';
import type { Files, Folders, Pack, Project, Tenet } from './types';

/** Settings under which the types of an example can be read. */
const TSCONFIG = `{ "compilerOptions": { "strict": true, "noUncheckedIndexedAccess": true, "target": "ES2023", "lib": ["ES2023", "DOM"], "module": "Preserve", "moduleResolution": "Bundler", "allowSyntheticDefaultImports": true, "jsx": "react-jsx", "types": [], "noEmit": true } }`;

/** Where each file has a line its author marked as wrong. */
const marked = (files: Files): string[] =>
  Object.entries(files).flatMap(([file, text]) => text.split('\n').flatMap((line, index) => (line.includes('✗') ? [`${file}:${index + 1}`] : [])));

/** Runs `use` in a folder that holds these files, and is gone after. */
const onDisk = async <Answer>(files: Files, use: (root: string) => Promise<Answer>): Promise<Answer> => {
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'tenets-example-')));
  try {
    for (const [name, text] of Object.entries(files)) {
      mkdirSync(dirname(join(root, name)), { recursive: true });
      writeFileSync(join(root, name), text);
    }
    return await use(root);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
};

/** What is wrong between a tenet's example and what its checks find in it. */
const difference = async (tenet: Tenet, project: Project, files: Files): Promise<string[]> => {
  const all = await Promise.all(checksOf(tenet).map(async ({ finds }) => finds(project.repo)));
  const found = all.flat();
  const places = new Set(found.map(({ file = '', line = 1 }) => `${file}:${line}`));
  const wanted = marked(files);
  const rules = new Set(found.map(({ rule }) => rule));
  const named = checksOf(tenet).flatMap(({ lint }) => Object.entries(lint?.rules ?? {}).flatMap(([rule, how]) => (how === 'off' ? [] : [rule])));
  return [
    ...wanted.filter((place) => !places.has(place)).map((place) => `${tenet.id}: marked as wrong, and not found: ${place}`),
    ...[...places].filter((place) => !wanted.includes(place)).map((place) => `${tenet.id}: found, and not marked as wrong: ${place}`),
    ...named.filter((rule) => !rules.has(rule)).map((rule) => `${tenet.id}: no line of the example breaks the rule ${rule}`),
  ];
};

/**
 * Tries a tenet's example: its checks must find each line marked `✗`, and no other. Give it the packs the tenet's folders
 * come from. A tenet that is only taught, or whose check needs more than files, has no example to try.
 */
export const exampleProblems = async (tenet: Tenet, packs: Pack[], folders: Folders = {}): Promise<string[]> => {
  const checks = checksOf(tenet);
  if (checks.length === 0 || !tenet.example) {
    return [];
  }
  const { fill } = projectOf(madeUp({}), { packs, folders });
  const files = Object.fromEntries(Object.entries(tenet.example).map(([file, text]) => [fill(file), fill(text)]));
  // Nothing but this tenet, so what another finds in the example is no matter.
  const alone = withNeeds(packs).map((pack) => ({ ...pack, tenets: [], needs: [] }));
  const config = { packs: alone, folders, tenets: [tenet] };
  if (!checks.some(({ lint, job }) => lint !== undefined || job === 'types')) {
    return difference(tenet, projectOf(madeUp(files), config), files);
  }
  const all = { 'tsconfig.json': TSCONFIG, ...files };
  return onDisk(all, async (root) => difference(tenet, projectOf({ ...madeUp(all), root }, config), files));
};
