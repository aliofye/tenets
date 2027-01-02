import { imports, lines } from '../../checks';
import type { Pack, Repo, Tenet } from '../../engine/types';
import { typescript } from '../typescript/pack';
import { editedMigrations } from './migrations';

const CONFIGS = ['ts', 'js', 'mjs', 'json'].map((ending) => `drizzle.config.${ending}`);

/** The folder Drizzle writes its migrations into, by its config. */
const migrationsFolder = (config: string): string =>
  (/\bout["']?\s*:\s*["'](?<folder>[^"']+)["']/.exec(config)?.groups?.folder ?? 'drizzle').replaceAll(/^\.\/|\/$/g, '');

const folders = (read: Repo['read']): string[] => {
  const [config] = CONFIGS.flatMap((file) => read(file) ?? []);
  return config === undefined ? [] : [migrationsFolder(config)];
};

const tenets: Tenet[] = [
  {
    id: 'drizzle/codebase-first',
    says: 'The schema in the code is the source of truth, and `drizzle-kit generate` writes the migrations',
    why: 'The two then never disagree',
    how: 'Edit the schema, generate, and commit both',
    source: { name: 'Drizzle, Migrations', url: 'https://orm.drizzle.team/docs/migrations' },
    // A push to a database of your own is how Drizzle has you try a schema out, and a script does not say whose it is.
    severity: 'warn',
    check: lines({
      pattern: /^(?!.*(?:\blocal|(?<!la)test|\bdev)).*\bdrizzle-kit(?:@\S+)?\s+push\b/i,
      files: ['**/package.json', '.github', '**/scripts', '**/*.sh'],
      inTexts: true,
    }),
    review: { changes: /\b(?:pg|sqlite|mysql)Table\(|\brelations\(/ },
    example: { 'package.json': '{ "scripts": {\n  "db:push": "drizzle-kit push", ✗\n  "db:generate": "drizzle-kit generate"\n} }\n' },
  },
  {
    id: 'drizzle/immutable-migrations',
    says: 'A migration that has been applied never changes',
    why: 'It has run on real databases, and a changed one never runs again there',
    how: 'Never edit, format, rename or delete it. Fix a mistake with a new migration. What the schema cannot say, such as moving data, goes in one you write yourself: `drizzle-kit generate --custom`',
    source: { name: 'Flyway, Versioned migrations', url: 'https://documentation.red-gate.com/fd/versioned-migrations-273973333.html' },
    check: { finds: ({ root, read }) => editedMigrations(root, folders(read)) },
  },
  {
    id: 'drizzle/repository',
    withPack: 'structure',
    says: 'Only {store}/ imports Drizzle',
    why: 'The rest asks for what it wants in its own words, so a query is written once, and a test needs no database',
    how: 'Give {store}/ a function named for what the app asks',
    source: { name: 'Fowler, Repository', url: 'https://martinfowler.com/eaaCatalog/repository.html' },
    check: imports({ files: ['{server}', '{web}', '{mobile}', '{shared}'], disallow: ['drizzle-orm', 'drizzle-kit'], ignores: ['{store}'] }),
    example: {
      '{server}/orders/ordersService.ts': "import { eq } from 'drizzle-orm'; // ✗\nimport { orderStore } from '../store/orderStore';\n",
      '{store}/orderStore.ts': "import { eq } from 'drizzle-orm';\n",
    },
  },
];

export const drizzle = (): Pack => ({
  name: 'drizzle',
  about: 'Drizzle, with migrations that never change once applied',
  directory: import.meta.dirname,
  needs: [typescript()],
  ignores: folders,
  tenets,
});
