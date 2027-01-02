import { lineAt, quotedIn } from '../engine/source';
import type { Check } from '../engine/types';
import { lines } from './lines';

/** A block with nothing in it but space and comments. */
const EMPTY_BLOCK = String.raw`\{(?:\s|\/\/[^\n]*|\/\*[\s\S]*?\*\/)*\}`;

/** What stands in for a result that failed: a literal, or a value the code already had (`fallback`, `path`). */
const PLACEHOLDER = String.raw`(?:\[\]|\(\{\}\)|\{\}|'[^'\n]*'|"[^"\n]*"|[\w$]+(?:\.[\w$]+)*)`;

/** Space and comments, which do nothing. */
const NOTHING = String.raw`(?:\s|\/\/[^\n]*|\/\*[\s\S]*?\*\/)*`;

/** A `catch` block that is empty or only returns a placeholder, a `.catch` that does the same, the second half of a `.then` too, and an error listener that does nothing. Returning the error itself drops nothing. */
const SWALLOWS = new RegExp(
  [
    String.raw`\bcatch\s*(?:\([^)]*\))?\s*${EMPTY_BLOCK}`,
    String.raw`\bcatch\s*(?:\(\s*(?:(?<caught>[\w$]+)(?![\w$])|(?![\w$]))[^)]*\))?\s*\{${NOTHING}return(?:\s+(?!\k<caught>\s*;)${PLACEHOLDER})?;${NOTHING}\}`,
    String.raw`\.on\('error',\s*\(\s*\w*\s*\)\s*=>\s*${EMPTY_BLOCK}\s*\)`,
    String.raw`\.catch\(\s*(?:\(\s*(?<given>[\w$]*)\s*\)|(?<bare>[\w$]+))\s*=>\s*(?!(?:\k<given>\k<bare>)\s*,?\s*\))(?:${EMPTY_BLOCK}|${PLACEHOLDER})\s*,?\s*\)`,
    String.raw`\.then\(\s*(?:\(\s*\w*\s*\)\s*=>\s*)?[\w$.]+\s*,\s*\(\s*\)\s*=>\s*(?:${EMPTY_BLOCK}|${PLACEHOLDER})\s*,?\s*\)`,
  ].join('|'),
  'g',
);

/** The lines where an error is caught and nothing is done with it. No comment makes that right: what is fine to ignore is told from the rest in the code. */
const swallowedAt = (source: string): number[] => {
  const isQuoted = quotedIn(source);
  return [...source.matchAll(SWALLOWS)].flatMap(({ index }) => (isQuoted(index) ? [] : [lineAt(source, index)]));
};

/** No error is caught and forgotten. */
export const swallowedErrors = (): Check => lines({ pattern: swallowedAt });
