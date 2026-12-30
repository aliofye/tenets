import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { runTool } from '../../engine/runTool';
import type { Finding, Repo, Tool } from '../../engine/types';
import { referencesIn } from '../../setup/linkSettings';
import { changeSettings } from '../../setup/settingsFile';
import { madeStrict, notStrict } from './strictSettings';

type Read = Repo['read'];

/** The files that hold the project's settings: its tsconfig.json, or those it only points to, as Vite's does. */
const settingsIn = (read: Read): string[] => {
  const parts = referencesIn(read('tsconfig.json') ?? '');
  return parts.length > 0 ? parts : ['tsconfig.json'];
};

/** The strict settings the project lacks. It holds them itself, since its build reads them and must not need Tenets. */
export const looseSettings = ({ read }: Repo): Finding[] =>
  settingsIn(read).flatMap((file) => {
    const text = read(file);
    return text === null ? [] : notStrict(text).map((name) => ({ file, says: `lacks "${name}": true` }));
  });

const errorIn = (text: string): Finding => {
  const [, file, line, says = text] = /^(\S[^(\n]*)\((\d+),\d+\): (?:error )?([\s\S]*)$/.exec(text) ?? [];
  return file === undefined ? { says: text } : { file, line: Number(line), says };
};

export const tsc: Tool = {
  name: 'tsc',
  job: 'types',
  runs: ['typescript'],
  packages: ['@types/node'],
  settings: ['tsconfig.json'],
  finds: async ({ repo }) => {
    const parts = referencesIn(repo.read('tsconfig.json') ?? '');
    const { ok, said } = await runTool(['tsc', ...(parts.length > 0 ? ['-b'] : []), '--noEmit', '--pretty', 'false'], repo.root);
    return ok ? [] : said.split(/\n(?=\S)/).map(errorIn);
  },
  configure: ({ repo: { root } }) => {
    const read = (file: string) => (existsSync(join(root, file)) ? readFileSync(join(root, file), 'utf8') : null);
    return settingsIn(read).flatMap((file) => changeSettings({ root, file }, {}, madeStrict));
  },
};
