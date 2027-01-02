import { callsTo, withoutComments } from '../../checks';

const CALLS = /\.(?:query|execute|prepare|exec|run|all|get|unsafe|raw|\$queryRawUnsafe|\$executeRawUnsafe)(?:<[^()]*>)?\(/;
/** SQL that is given as it is, whatever part of a query it holds. */
const AS_IS = /(?:\.(?:unsafe|\$queryRawUnsafe|\$executeRawUnsafe)|(?<!\b(?:log|logger|console)\??)\.raw)(?:<[^()]*>)?\(/;

/** How a query starts, in the words that make it SQL and not a sentence. */
const SQL =
  /^['"`]\s*(?:select\s|insert\s+into\s|update\s+\S+\s+set\s|delete\s+from\s|with\s+\S+\s+as\s|(?:drop|alter|create)\s+(?:table|index|view|schema|database)\s)/i;

const PLAIN = /'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"/g;
const VALUES = /\$\{(?<value>(?:[^{}]|\{[^{}]*\})*)\}/g;

/** One of the columns the code lists, whichever key is asked for: `SORT_COLUMNS[key]`. */
const LISTED = /^(?:[A-Z\d]+_)*(?:COLUMNS?|FIELDS?|ORDERS?|SORTS?|TABLES?)(?:_[A-Z\d]+)*(?:\[[^\]]+\]|\.\w+)$/;

/** Placeholders made for a list, or a name written in the code: neither comes from outside. */
const isSafe = (value: string): boolean =>
  /[=]>\s*['"`][?$]/.test(value) || /placeholders$/i.test(value) || /^[A-Z][A-Z\d_]*$/.test(value) || LISTED.test(value);

/** What is put in a text: the values of a template, and what is joined to it with `+`. */
const valuesIn = (text: string): string[] => {
  const templates = [...text.matchAll(/`(?:\\[^]|[^`\\])*`/g)].flatMap(({ 0: template }) =>
    [...template.matchAll(VALUES)].map(([, value = '']) => value.trim()),
  );
  const joined = text
    .replaceAll(/`(?:\\[^]|[^`\\])*`/g, '')
    .replaceAll(PLAIN, '')
    .split('+')
    .map((value) => value.trim());
  return [...templates, ...joined].filter(Boolean);
};

/** The query itself, also when it is given as `{ text }`. */
const queryOf = (arg = ''): string =>
  arg.replace(/^\{\s*(?:text|sql)\s*:\s*/, '').replace(/,\s*\w+:?[^`'"]*\}$|\s*\}$/, (end) => (arg.startsWith('{') ? '' : end));

const built = (source: string, calls: RegExp, isQuery: (text: string) => boolean): number[] =>
  callsTo(calls, source)
    .map(({ line, args: [first] }) => ({ line, text: queryOf(first) }))
    .filter(({ text }) => isQuery(text) && valuesIn(text).some((value) => !isSafe(value)))
    .map(({ line }) => line);

/** The lines where SQL is put together from values, each where its call starts. */
export const builtSql = (source: string): number[] => {
  const code = withoutComments(source);
  return [...new Set([...built(code, CALLS, (text) => SQL.test(text)), ...built(code, AS_IS, (text) => /^['"`]/.test(text))])].toSorted((a, b) => a - b);
};
