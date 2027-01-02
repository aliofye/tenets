import { parseSync } from 'oxc-parser';
import type { ObjectExpression } from 'oxc-parser';
import { keyOf, propertiesOf } from './configSource';

/** The text of a JSON file as code, so each part has its place in it. */
const objectIn = (text: string): ObjectExpression => {
  const [line] = parseSync('package.ts', `(${text})`).program.body;
  const value = line?.type === 'ExpressionStatement' && line.expression.type === 'ParenthesizedExpression' ? line.expression.expression : undefined;
  if (value?.type !== 'ObjectExpression') {
    throw new Error('package.json cannot be read: put that right first');
  }
  return value;
};

/** One bracket stands before the text that was read. */
const at = (place: number): number => place - 1;

/** The spaces before the last entry of an object, a line end and all, or nothing in an empty one. */
const gapOf = (text: string, object: ObjectExpression): string | undefined => {
  const all = propertiesOf(object);
  const last = all.at(-1);
  return last && /\s*$/.exec(text.slice(0, at(last.start)))?.[0];
};

const append = (text: string, object: ObjectExpression, entry: string): string => {
  const end = at(propertiesOf(object).at(-1)?.end ?? object.start + 1);
  const gap = gapOf(text, object);
  return gap === undefined ? `${text.slice(0, end)}${entry}${text.slice(at(object.end) - 1)}` : `${text.slice(0, end)},${gap}${entry}${text.slice(end)}`;
};

const groupIn = (text: string, group: string) => {
  const whole = objectIn(text);
  const found = propertiesOf(whole).find((one) => keyOf(one) === group);
  return { whole, found, object: found?.value.type === 'ObjectExpression' ? found.value : undefined };
};

/** A package.json with this entry in a group such as `scripts`, in place of the one by that name or after the others. Everything else stays as it was written. */
export const withEntry = (text: string, group: string, [name, value]: [string, string]): string => {
  const { whole, found, object } = groupIn(text, group);
  const written = JSON.stringify(value);
  const there = object && propertiesOf(object).find((one) => keyOf(one) === name);
  if (there) {
    return `${text.slice(0, at(there.value.start))}${written}${text.slice(at(there.value.end))}`;
  }
  const entry = `${JSON.stringify(name)}: ${written}`;
  if (object && object.properties.length > 0) {
    return append(text, object, entry);
  }
  const outer = gapOf(text, whole) ?? '\n  ';
  const made = `{${outer}${outer.replace(/^[^]*\n/, '')}${entry}${outer}}`;
  if (found) {
    return `${text.slice(0, at(found.value.start))}${made}${text.slice(at(found.value.end))}`;
  }
  return append(text, whole, `${JSON.stringify(group)}: ${made}`);
};

/** A package.json without the entry, and without the group when that leaves it empty. */
export const withoutEntry = (text: string, group: string, name: string): string => {
  const { whole, found, object } = groupIn(text, group);
  const entries = object ? propertiesOf(object) : [];
  const entry = entries.find((one) => keyOf(one) === name);
  if (!found || !entry) {
    return text;
  }
  const [all, gone] = entries.length === 1 ? [propertiesOf(whole), found] : [entries, entry];
  const index = all.findIndex(({ start }) => start === gone.start);
  const [before, after] = [all[index - 1], all[index + 1]];
  const start = before ? before.end : gone.start;
  const end = before || !after ? gone.end : after.start;
  return `${text.slice(0, at(start))}${text.slice(at(end))}`;
};
