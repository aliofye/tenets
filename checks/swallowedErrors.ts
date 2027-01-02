import { lineAt, quotedIn } from '../engine/source';
import type { Check } from '../engine/types';
import { lines } from './lines';

/** The comment that says why an error is dropped on purpose: `// Dropped: <reason>`, directly above the line that drops it. */
const DROPPED = '// Dropped: ';

/** A block with nothing in it but space and comments. */
const EMPTY_BLOCK = String.raw`\{(?:\s|\/\/[^\n]*|\/\*[\s\S]*?\*\/)*\}`;

/** What stands in for a result that failed: a literal, or a value the code already had (`fallback`, `path`). */
const PLACEHOLDER = String.raw`(?:\[\]|\(\{\}\)|\{\}|'[^'\n]*'|"[^"\n]*"|[\w$]+(?:\.[\w$]+)*)`;

/** Space and comments, which do nothing. */
const NOTHING = String.raw`(?:\s|\/\/[^\n]*|\/\*[\s\S]*?\*\/)*`;

/** A `catch` block that is empty or only returns a placeholder, a `.catch` that does the same, and an error listener that does nothing. Returning the error itself drops nothing. */
const SWALLOWS = new RegExp(
  [
    String.raw`\bcatch\s*(?:\([^)]*\))?\s*${EMPTY_BLOCK}`,
    String.raw`\bcatch\s*(?:\(\s*(?:(?<caught>[\w$]+)(?![\w$])|(?![\w$]))[^)]*\))?\s*\{${NOTHING}return(?:\s+(?!\k<caught>\s*;)${PLACEHOLDER})?;${NOTHING}\}`,
    String.raw`\.on\('error',\s*\(\s*\w*\s*\)\s*=>\s*${EMPTY_BLOCK}\s*\)`,
    String.raw`\.catch\(\s*(?:\(\s*(?<given>[\w$]*)\s*\)|(?<bare>[\w$]+))\s*=>\s*(?!(?:\k<given>\k<bare>)\s*,?\s*\))(?:${EMPTY_BLOCK}|${PLACEHOLDER})\s*,?\s*\)`,
  ].join('|'),
  'g',
);

/** A reason worth the name: some words after the marker. */
const REASON = new RegExp(`${DROPPED.replaceAll('/', '\\/')}\\S.{9,}`);

/** The lines where an error is dropped with no `// Dropped: <reason>` directly above, or inside the block. */
const droppedAt = (source: string): number[] => {
  const isQuoted = quotedIn(source);
  return [...source.matchAll(SWALLOWS)].flatMap((match) => {
    if (isQuoted(match.index)) {
      return [];
    }
    const lineStart = source.lastIndexOf('\n', match.index - 1);
    const lineAbove = source.lastIndexOf('\n', lineStart - 1) + 1;
    return REASON.test(source.slice(lineAbove, match.index + match[0].length)) ? [] : [lineAt(source, match.index)];
  });
};

/** No error is caught and forgotten without a reason. */
export const swallowedErrors = (): Check => lines({ pattern: droppedAt });
