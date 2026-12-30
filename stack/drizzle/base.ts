import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Base } from '../../core/types';
import { editedMigrations } from './migrations';

const CONFIGS = ['ts', 'js', 'mjs', 'json'].map((ending) => `drizzle.config.${ending}`);

/** The folder Drizzle writes its migrations into, by its config. */
export const migrationsFolder = (config: string): string => (/\bout["']?\s*:\s*["']([^"']+)["']/.exec(config)?.[1] ?? 'drizzle').replace(/^\.\/|\/$/g, '');

const toolFolders = (root: string): string[] => {
  const config = CONFIGS.map((file) => join(root, file)).find((file) => existsSync(file));
  return config ? [migrationsFolder(readFileSync(config, 'utf8'))] : [];
};

export const drizzle: Base = {
  name: 'drizzle',
  about: "Leaves Drizzle's migrations as it wrote them, and never lets one that is out change",
  folder: import.meta.dirname,
  needs: ['typescript'],
  toolFolders,
  guards: () => [
    { name: 'Migrations', keeps: 'A migration that is out never changes', finds: () => editedMigrations(process.cwd(), toolFolders(process.cwd())) },
  ],
};
