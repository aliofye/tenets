import { lines } from '../../checks';
import type { Pack, Tenet } from '../../engine/types';
import { typescript } from '../typescript/pack';

const tenets: Tenet[] = [
  {
    id: 'zod/infer-types',
    says: 'The type is inferred from the schema',
    why: '`satisfies ZodType` lets a schema miss an optional field, and that field is lost on read',
    how: 'Take the type from the schema with `z.infer`. When the type must exist on its own, as a contract the browser reads, tie them with `exactly<Order>()(schema)` (`bunx tenets copy exactly`)',
    source: { name: 'Zod, Inferring types', url: 'https://zod.dev/basics#inferring-types' },
    check: lines({ pattern: /\bsatisfies\s+(?:z\.)?ZodType\b/ }),
    example: {
      'server/order.ts': 'export const order = z.object({}) satisfies z.ZodType<Order>; // ✗\nexport const fine = exactly<Order>()(z.object({}));\n',
    },
  },
  {
    id: 'zod/report-every-issue',
    says: "An invalid form reports every issue, by field and in the person's words",
    why: 'They fix them all at once, instead of one for each try',
    how: 'Use `z.flattenError`, and show each message beside its field',
    source: [
      { name: 'Zod, Formatting errors', url: 'https://zod.dev/error-formatting' },
      { name: 'GOV.UK Design System, Error summary', url: 'https://design-system.service.gov.uk/components/error-summary/' },
    ],
    check: lines({ pattern: /\berror\??\.(?:issues|errors)(?:\?\.)?(?:\[0\]|\??\.at\(0\))/ }),
    review: { files: ['**/*.tsx', '{web}', '{mobile}'], changes: /safeParse|flattenError|treeifyError|\.issues/ },
    example: { 'web/form.ts': 'export const first = result.error.issues[0]?.message; // ✗\nexport const all = z.flattenError(result.error).fieldErrors;\n' },
  },
];

export const zod = (): Pack => ({
  name: 'zod',
  about: 'Schemas that check what comes in, and never drift from their types',
  directory: import.meta.dirname,
  needs: [typescript()],
  detects: { packages: ['zod'] },
  tenets,
});
