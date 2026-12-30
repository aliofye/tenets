# Zod

- **Parse at the edge, once.** A request, a file, another service's answer, a model's reply: turn it into a typed value where it comes in, and let everything inside trust the type. A check repeated deeper means nobody knows who checked.
- **The schema is the type.** Write the schema and take the type from it with `z.infer`. When the type must exist on its own, as a contract the browser reads, tie them with `exactly<Order>()(schema)` (`bunx tenets copy exactly`): `satisfies ZodType` misses an optional field the schema forgot, and drops it on read ✓.
- **Say what is wrong in the person's words.** The first problem, by the name of the field, is enough.
