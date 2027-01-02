import { callsTo, withoutComments } from '../../checks';

/** A cast to a type that promises something. `unknown` promises nothing, and `const` is no type. */
const CAST = String.raw`\s*as\s+(?!unknown\b|const\b|Record<string, unknown>|\{ \[\w+: string\]: unknown|\{\s*(?:\w+\??:\s*unknown\b(?:\s*[;,]\s*|\s+|(?=\})))+\}(?!\s*(?:[&[]|\|(?!\s*(?:null|undefined)\b))))`;
const CASTS = new RegExp(`^${CAST}`);
/** `(await answer.json()) as Order`. */
const ANSWER = new RegExp(String.raw`\(\s*await\s[^;{}]{1,300}?\.json\(\)\s*\)${CAST}`, 'g');

const lineAt = (code: string, index: number): number => code.slice(0, index).split('\n').length;

/** The lines where JSON is said to be of a type, and nothing looked whether it is. A copy made by way of JSON is what it was. */
export const unparsedJson = (source: string): number[] => {
  const code = withoutComments(source);
  const texts = callsTo(/\bJSON\.parse\(/, code).filter(({ args: [text = ''], after }) => CASTS.test(after) && !text.startsWith('JSON.stringify('));
  return [...texts.map(({ line }) => line), ...[...code.matchAll(ANSWER)].map(({ index }) => lineAt(code, index))];
};

/** Nearly as much as `callsTo` reads: what follows a longer call isn't known. */
const LONG = 3500;

/** The lines that start a timer without keeping what stops it. One that never holds the program up is fine. */
export const lostIntervals = (source: string): number[] =>
  callsTo(/(?<=[;{}]\s*|^)(?:globalThis\.|window\.)?setInterval\(/, withoutComments(source))
    .filter(({ args, after }) => !after.trimStart().startsWith('.') && args.join('').length < LONG)
    .map(({ line }) => line);
