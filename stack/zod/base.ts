import { readRepoFile, repoFiles } from '../../core/repoFiles';
import type { Base } from '../../core/types';
import { isModule } from '../typescript/checks/imports';
import { ruleBreaks } from '../typescript/checks/ownRules';

/** `satisfies` accepts a schema that leaves out an optional field, which is then dropped on read without a word. */
const looseSchemas = (): string[] =>
  ruleBreaks(
    {
      name: 'a schema is held to its type exactly',
      why: '`satisfies ZodType` lets a schema miss an optional field, and that field is lost on read: take the type from the schema with z.infer, or tie them with `exactly` (bunx tenets copy exactly)',
      finds: /\bsatisfies\s+(?:z\.)?ZodType\b/,
    },
    repoFiles().filter(isModule),
    readRepoFile,
  );

export const zod: Base = {
  name: 'zod',
  about: 'Schemas that check what comes in, and never drift from their types',
  folder: import.meta.dirname,
  needs: ['typescript'],
  packages: ['zod'],
  guards: () => [{ name: 'Schemas', keeps: 'A schema and its type say the same', finds: looseSchemas }],
};
