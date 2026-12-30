/** Where the bracket that opens at `open` closes, counting the same brackets inside; the source's end when it never does. */
const closing = (source: string, open: number, [left, right]: [string, string]): number => {
  const step: Record<string, number> = { [left]: 1, [right]: -1 };
  const found = source
    .slice(open)
    .split('')
    .reduce(
      (state, char, index) => {
        if (state.end !== -1) return state;
        const depth = state.depth + (step[char] ?? 0);
        return { depth, end: depth === 0 ? index : -1 };
      },
      { depth: 0, end: -1 },
    );
  return found.end === -1 ? source.length : open + found.end;
};

/** The body of the `for await` loop starting at `at`, with where it starts: its block, or its one statement, up to the end of the line. */
const loopBody = (source: string, at: number): { start: number; body: string } => {
  const head = closing(source, source.indexOf('(', at), ['(', ')']);
  const start = head + 1 + source.slice(head + 1).search(/\S/);
  if (source[start] === '{') return { start, body: source.slice(start, closing(source, start, ['{', '}']) + 1) };
  const lineEnd = source.indexOf('\n', start);
  return { start, body: source.slice(start, lineEnd === -1 ? source.length : lineEnd) };
};

/** The lines with a `break` inside a `for await` loop, each a session left without saying why it ended. */
export const sessionBreaks = (source: string): number[] =>
  [...source.matchAll(/\bfor await\s*\(/g)].flatMap(({ index }) => {
    const { start, body } = loopBody(source, index);
    return [...body.matchAll(/\bbreak\b/g)].map((found) => source.slice(0, start + found.index).split('\n').length);
  });
