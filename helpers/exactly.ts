// zod has no check that a schema covers a type: `satisfies z.ZodType<T>` only asks that what the schema reads fits T,
// so a schema that leaves out an optional field passes, and that field is dropped on read.

/** A zod schema, by the one part of it this needs: so this file needs no zod. */
interface Schema {
  _zod: { output: unknown };
}

/**
 * A type as plain data, all the way down: intersections merged, `readonly` dropped, and every key required, its value
 * boxed so `-?` keeps the `undefined` an optional key adds. So `a?: X` and a transform's `a: X | undefined` read the
 * same, while `a: X` and `a?: X` differ, and so does a key one side lacks.
 */
type Plain<T> = T extends (...args: never[]) => unknown
  ? T
  : T extends readonly unknown[]
    ? { -readonly [K in keyof T]: Plain<T[K]> }
    : T extends object
      ? { -readonly [K in keyof T]-?: [Plain<T[K]>] }
      : T;

/** True only when A and B are the same type: TypeScript's own identity check. */
// eslint-disable-next-line typescript/no-unnecessary-type-parameters -- the identity check is a generic function on each side
type Same<A, B> = (<G>() => G extends A ? 1 : 2) extends <G>() => G extends B ? 1 : 2 ? true : false;

/** Why a schema and its type differ, at the top level: the keys each has that the other lacks. */
interface Mismatch<Read, T> {
  schemaLacks: Exclude<keyof T, keyof Read>;
  typeLacks: Exclude<keyof Read, keyof T>;
}

/**
 * Ties a schema to the type it stands for: `exactly<Pending>()(z.object({…}))` compiles only when what the schema reads
 * is that type, every key and whether it may be empty alike, nested objects too. A missing, extra or mistyped field
 * fails the call for want of a second argument, `schemaDiffersFromType`, whose type names the top-level keys either side
 * lacks. (The check sits in a rest parameter so it never steers how TypeScript infers the schema's type.)
 */
export const exactly =
  <T>() =>
  <S extends Schema>(
    schema: S,
    ..._schemaDiffersFromType: Same<Plain<S['_zod']['output']>, Plain<T>> extends true ? [] : [schemaDiffersFromType: Mismatch<S['_zod']['output'], T>]
  ): S =>
    schema;
