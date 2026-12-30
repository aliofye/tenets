import { lines } from '../../checks';
import type { Pack, Tenet } from '../../engine/types';
import { typescript } from '../typescript/pack';

const tenets: Tenet[] = [
  {
    id: 'zod/parse-once-at-the-edge',
    says: 'Parse at the edge, once',
    why: 'A check repeated deeper means nobody knows who checked',
    how: "Turn a request, a file, another service's answer or a model's reply into a typed value where it comes in, and let everything inside trust the type",
  },
  {
    id: 'zod/the-schema-is-the-type',
    says: 'The schema is the type',
    why: '`satisfies ZodType` lets a schema miss an optional field, and that field is lost on read',
    how: 'Take the type from the schema with `z.infer`. When the type must exist on its own, as a contract the browser reads, tie them with `exactly<Order>()(schema)` (`bunx tenets copy exactly`)',
    check: lines({ pattern: /\bsatisfies\s+(?:z\.)?ZodType\b/ }),
    example: {
      'server/order.ts': 'export const order = z.object({}) satisfies z.ZodType<Order>; // ✗\nexport const fine = exactly<Order>()(z.object({}));\n',
    },
  },
  {
    id: 'zod/say-what-is-wrong',
    says: "Say what is wrong in the person's words",
    why: 'They have to put it right',
    how: 'The first problem, by the name of the field, is enough',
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
