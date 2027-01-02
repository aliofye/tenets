/**
 * Fills a Markdown template, so a prompt or a long message can live in a file of its own: `{{name}}` is replaced by a
 * value, and `{{#name}}…{{/name}}` shows its text only when the value is truthy. A section tag alone on its line takes
 * its line break with it. There is no other logic: code passes values, never sentences. The file's last line break is
 * not part of the text, even when a section's tag took it.
 */

/** A value for a placeholder (a string or number) or a section (shown when truthy). */
type Value = string | number | boolean | null | undefined;
export type Values = Record<string, Value>;

const SECTION = /\{\{#(?<key>\w+)\}\}(?<body>[\s\S]*?)\{\{\/\k<key>\}\}/g;
const PLACEHOLDER = /\{\{(?<key>\w+)\}\}/g;
/** A section tag alone on its line. */
const TAG_LINE = /^(?<tag>\{\{[#/]\w+\}\})\n/gm;

/** Every name the template uses, in placeholders and sections. */
const namesIn = (template: string): Set<string> => new Set([...template.matchAll(/\{\{[#/]?(?<key>\w+)\}\}/g)].map((match) => match[1] ?? ''));

/** Zero, an empty text and `false` leave a section out. */
const isShown = (value: Values[string] | undefined): boolean => value !== undefined && value !== '' && value !== 0 && value !== false;

/** The template with its sections shown or left out by their values, inner sections first. */
const sections = (template: string, values: Values, name: string): string =>
  template.replace(SECTION, (_whole, key: string, body: string) => {
    if (!(key in values)) {
      throw new Error(`Template ${name}: no value for the section {{#${key}}}`);
    }
    return isShown(values[key]) ? sections(body, values, name) : '';
  });

const placeholders = (text: string, values: Values, name: string): string =>
  text.replace(PLACEHOLDER, (_whole, key: string) => {
    const value = values[key];
    if (typeof value !== 'string' && typeof value !== 'number') {
      throw new TypeError(`Template ${name}: no value for {{${key}}}`);
    }
    return String(value);
  });

/** Fills a template with values: throws on a placeholder with no value, a leftover tag, or a value the template doesn't use. */
export const fill = (template: string, values: Values, name = 'template'): string => {
  const used = namesIn(template);
  const unused = Object.keys(values).filter((key) => !used.has(key));
  if (unused.length > 0) {
    throw new Error(`Template ${name}: the template does not use ${unused.join(', ')}`);
  }
  const shown = sections(template.replace(TAG_LINE, '$<tag>'), values, name);
  const stray = /\{\{[#/]\w+\}\}/.exec(shown);
  if (stray) {
    throw new Error(`Template ${name}: ${stray[0]} has no matching tag`);
  }
  const text = placeholders(shown, values, name);
  return template.endsWith('\n') ? text.replace(/\n$/, '') : text;
};
