import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Finding, Repo, Tool } from '../../engine/types';
import { changeSettings } from '../../setup/settingsFile';
import { runBun } from './runBun';
import { looseIn, madeStrict } from './strictSettings';

/** The files a TypeScript config only points to, or none when it holds the settings itself. */
const referencesIn = (tsconfig: string): string[] =>
  [...(/"references"\s*:\s*\[([^\]]*)\]/.exec(tsconfig)?.[1] ?? '').matchAll(/"path"\s*:\s*"([^"]+)"/g)].map(([, path = '']) =>
    path.endsWith('.json') ? path : `${path}/tsconfig.json`,
  );

type Read = Repo['read'];

/** The files that hold the project's settings: its tsconfig.json, or those it only points to, as Vite's does. */
const settingsIn = (read: Read): string[] => {
  const parts = referencesIn(read('tsconfig.json') ?? '');
  return parts.length > 0 ? parts : ['tsconfig.json'];
};

/** The strict settings the project lacks. It holds them itself, since its build reads them and must not need Tenets. */
export const looseSettings = ({ read }: Repo): Finding[] =>
  settingsIn(read).flatMap((file) => (read(file) === null ? [] : looseIn(file, read).map((name) => ({ file, says: `lacks "${name}": true` }))));

const errorIn = (text: string): Finding => {
  const [, file, line, says = text] = /^(\S[^(\n]*)\((\d+),\d+\): (?:error )?([\s\S]*)$/.exec(text) ?? [];
  return file === undefined ? { says: text } : { file, line: Number(line), says };
};

/** Bun says how many there are first, and then each. */
const errorsIn = (said: string): Finding[] => {
  const found = said.split(/\n(?=\S)/).map(errorIn);
  const placed = found.filter(({ file }) => file !== undefined);
  return placed.length > 0 ? placed : found;
};

export const check: Tool = {
  name: 'bun check',
  job: 'types',
  settings: ['tsconfig.json'],
  finds: async ({ repo }) => {
    const parts = referencesIn(repo.read('tsconfig.json') ?? '');
    const { ok, said } = await runBun(['check', '--no-script', '--no-pretty', '--all', ...(parts.length > 0 ? ['-b'] : [])], repo.root);
    return ok ? [] : errorsIn(said);
  },
  configure: ({ repo: { root } }) => {
    const read = (file: string) => (existsSync(join(root, file)) ? readFileSync(join(root, file), 'utf8') : null);
    return settingsIn(read)
      .filter((file) => looseIn(file, read).length > 0)
      .flatMap((file) => changeSettings({ root, file }, {}, madeStrict));
  },
};
