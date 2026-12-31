type Fields = Record<string, unknown>;

/** The fields of a value from outside, or none when it has none. */
export const fieldsOf = (value: unknown): Fields => (typeof value === 'object' && value !== null && !Array.isArray(value) ? { ...value } : {});

/** The fields in a text of JSON. */
export const fieldsIn = (text: string): Fields => fieldsOf(JSON.parse(text));

/** Only the fields that are of one type, such as the texts in the `scripts` of a package.json. */
export const textsOf = (value: unknown): Record<string, string> =>
  Object.fromEntries(Object.entries(fieldsOf(value)).flatMap(([name, text]) => (typeof text === 'string' ? [[name, text]] : [])));

export const countsOf = (value: unknown): Record<string, number> =>
  Object.fromEntries(Object.entries(fieldsOf(value)).flatMap(([name, count]) => (typeof count === 'number' ? [[name, count]] : [])));
