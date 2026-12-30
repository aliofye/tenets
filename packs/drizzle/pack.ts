import type { Pack, Repo, Tenet } from '../../engine/types';
import { typescript } from '../typescript/pack';
import { editedMigrations } from './migrations';

const CONFIGS = ['ts', 'js', 'mjs', 'json'].map((ending) => `drizzle.config.${ending}`);

/** The folder Drizzle writes its migrations into, by its config. */
const migrationsFolder = (config: string): string => (/\bout["']?\s*:\s*["']([^"']+)["']/.exec(config)?.[1] ?? 'drizzle').replace(/^\.\/|\/$/g, '');

const folders = (read: Repo['read']): string[] => {
  const [config] = CONFIGS.flatMap((file) => read(file) ?? []);
  return config === undefined ? [] : [migrationsFolder(config)];
};

const tenets: Tenet[] = [
  {
    id: 'drizzle/change-the-schema',
    says: 'To change the database, edit the schema and run `drizzle-kit generate`',
    why: 'It writes the migration that fits, and the two never disagree',
    how: 'Commit both',
  },
  {
    id: 'drizzle/migrations-never-change',
    says: 'A migration that is out never changes',
    why: 'It has run on real databases, and a changed one never runs again there',
    how: 'Never write, edit, format or delete one by hand. Fix a mistake with a new migration',
    check: { finds: ({ root, read }) => editedMigrations(root, folders(read)) },
  },
];

export const drizzle = (): Pack => ({
  name: 'drizzle',
  about: "Leaves Drizzle's migrations as it wrote them, and never lets one that is out change",
  directory: import.meta.dirname,
  needs: [typescript()],
  ignores: folders,
  tenets,
});
