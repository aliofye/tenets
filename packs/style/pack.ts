import { type Case, colocatedTests, filenameCase } from '../../checks';
import type { Pack, FilePattern, Tenet } from '../../engine/types';
import { typescript } from '../typescript/pack';
import { sizeTenets, type Sizes } from './sizeTenets';
import { writingTenets } from './writingTenets';

export type StyleOptions = Sizes & {
  /** The case files are named in, by where they are: the first place that holds a file decides. */
  fileNames?: Record<FilePattern, Case>;
};

const FILE_NAMES: Record<FilePattern, Case> = { '**/*.tsx': 'PascalCase', '**/*.jsx': 'PascalCase', '**/*.ts': 'camelCase', '**/*.js': 'camelCase' };
const NAMED = {
  'web/Price.tsx': '\n',
  'web/priceTag.tsx': '// ✗\n',
  'server/runStore.ts': '\n',
  'server/RunStore.ts': '// ✗\n',
  'server/run-store.test.ts': '// ✗\n',
};

const named = (fileNames: Record<FilePattern, Case>): Tenet => ({
  id: 'style/file-names',
  says: `Files are named one way: ${Object.entries(fileNames)
    .map(([place, wanted]) => `\`${place}\` in ${wanted}`)
    .join(', ')}`,
  why: 'You can then guess the name of a file, and tell from it what is inside',
  check: filenameCase(fileNames),
  // The example is of the usual names.
  ...(fileNames === FILE_NAMES ? { example: NAMED } : {}),
});

const besideTests: Tenet = {
  id: 'style/tests-beside-what-they-test',
  says: 'A test sits beside the one file it tests, and is named after it: `price.test.ts` for `price.ts`',
  why: 'You then find it, move it and delete it with the file',
  check: colocatedTests(),
  example: { 'a/one.ts': '\n', 'a/one.test.ts': '\n', 'a/one.more.test.ts': '// ✗\n', 'a/two.tsx': '\n', 'a/two.test.ts': '// ✗ two.tsx has two.test.tsx\n' },
};

/** One taste in code, out of many: small, plain and written one way. Leave it out, or take it with sizes of your own. */
export const style = ({ fileNames = FILE_NAMES, ...sizes }: StyleOptions = {}): Pack => ({
  name: 'style',
  about: 'A taste in code: small, plain and written one way',
  directory: import.meta.dirname,
  needs: [typescript()],
  tenets: [...sizeTenets(sizes), ...writingTenets, named(fileNames), besideTests],
});
