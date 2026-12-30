/** The comment that says why an error is dropped on purpose: `// Dropped: <reason>`, directly above the line that drops it. */
export const DROPPED = '// Dropped: ';

/** A block with nothing in it but space and comments. */
const EMPTY_BLOCK = String.raw`\{(?:\s|\/\/[^\n]*|\/\*[\s\S]*?\*\/)*\}`;

/** What stands in for a result that failed: a literal, or a value the code already had (`fallback`, `path`). */
const PLACEHOLDER = String.raw`(?:\[\]|\(\{\}\)|\{\}|'[^'\n]*'|"[^"\n]*"|[\w$]+(?:\.[\w$]+)*)`;

/** Space and comments, which do nothing. */
const NOTHING = String.raw`(?:\s|\/\/[^\n]*|\/\*[\s\S]*?\*\/)*`;

/** A `catch` block that is empty or only returns a placeholder, a `.catch` that does the same, and an error listener that does nothing. */
const SWALLOWS = new RegExp(
  [
    String.raw`\bcatch\s*(?:\([^)]*\))?\s*${EMPTY_BLOCK}`,
    String.raw`\bcatch\s*(?:\([^)]*\))?\s*\{${NOTHING}return(?:\s+${PLACEHOLDER})?;${NOTHING}\}`,
    String.raw`\.on\('error',\s*\(\s*\w*\s*\)\s*=>\s*${EMPTY_BLOCK}\s*\)`,
    String.raw`\.catch\(\s*(?:\(\s*\w*\s*\)|\w+)\s*=>\s*(?:${EMPTY_BLOCK}|${PLACEHOLDER})\s*,?\s*\)`,
  ].join('|'),
  'g',
);

/** A reason worth the name: some words after the marker. */
const REASON = new RegExp(`${DROPPED.replaceAll('/', '\\/')}\\S.{9,}`);

/**
 * Errors dropped with no reason: each empty `catch` block or placeholder `.catch` without a `// Dropped: <reason>`
 * line directly above the line it starts on, or inside the block.
 */
export const silentCatches = (source: string): number =>
  [...source.matchAll(SWALLOWS)].filter((match) => {
    const lineStart = source.lastIndexOf('\n', match.index - 1);
    const lineAbove = source.lastIndexOf('\n', lineStart - 1) + 1;
    return !REASON.test(source.slice(lineAbove, match.index + match[0].length));
  }).length;
