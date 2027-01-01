import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const FOLDER = '.husky';

/** Whether Husky has the project's git hooks. It points git at its own folder, so hooks anywhere else would never run. */
export const hasHusky = (root: string): boolean => existsSync(join(root, FOLDER));

/** Adds what one of our hooks runs to the end of Husky's hook of that name, once. What was there still runs first. */
export const addToHusky = (root: string, name: string, hook: string) => {
  const file = join(root, FOLDER, name);
  const there = existsSync(file) ? readFileSync(file, 'utf8') : '';
  if (/\btenets\b/.test(there)) return;
  const ours = hook.replace(/^#!.*\n/, '').replace(/^exec /m, '');
  writeFileSync(file, `${there}${there === '' || there.endsWith('\n') ? '' : '\n'}${ours}`, { mode: 0o755 });
};
