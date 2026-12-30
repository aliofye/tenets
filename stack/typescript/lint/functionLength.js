// A function reads in one small piece: at most `max` lines of its own, not counting blank lines, comment lines or the
// bodies of functions nested in it. A nested helper is a piece of its own and is held to the same limit.

const FUNCTIONS = new Set(['FunctionDeclaration', 'FunctionExpression', 'ArrowFunctionExpression']);

/** The line each offset of the text is on, as a lookup from line starts. */
const lineIndex = (text) => {
  const starts = [0];
  for (const [index, char] of [...text].entries()) if (char === '\n') starts.push(index + 1);
  return (offset) => {
    const found = starts.findLastIndex((start) => start <= offset);
    return found + 1;
  };
};

/** The functions nested anywhere inside `node`, without descending into them. */
const nestedFunctions = (node, found = []) => {
  if (!node || typeof node !== 'object') return found;
  if (Array.isArray(node)) {
    // Call arguments and array items: a function there (`app.get(path, (context) => …)`) is nested too.
    for (const child of node) {
      if (FUNCTIONS.has(child?.type)) found.push(child);
      else nestedFunctions(child, found);
    }
    return found;
  }
  for (const [key, value] of Object.entries(node)) {
    if (key === 'parent' || !value || typeof value !== 'object') continue;
    if (FUNCTIONS.has(value.type)) found.push(value);
    else nestedFunctions(value, found);
  }
  return found;
};

const functionLength = {
  meta: {
    type: 'suggestion',
    schema: [{ type: 'object', properties: { max: { type: 'integer' } }, additionalProperties: false }],
    messages: { long: 'This function has {{lines}} lines of its own (limit {{max}}). Split it into named steps.' },
  },
  create: (context) => {
    const max = context.options[0]?.max ?? 30;
    const { text } = context.sourceCode;
    const lineOf = lineIndex(text);
    const lines = text.split('\n');
    const commentLines = new Set(
      context.sourceCode.getAllComments().flatMap((comment) => {
        const first = lineOf(comment.start);
        const last = lineOf(comment.end);
        return Array.from({ length: last - first + 1 }, (_, offset) => first + offset);
      }),
    );
    const isCode = (line) => {
      const content = lines[line - 1]?.trim() ?? '';
      if (!content) return false;
      // A line that is only a comment doesn't count; one with code before a trailing comment does.
      return !(commentLines.has(line) && (content.startsWith('//') || content.startsWith('/*') || content.startsWith('*')));
    };
    const check = (node) => {
      const first = lineOf(node.start);
      const last = lineOf(node.end);
      const nested = new Set(
        nestedFunctions(node.body).flatMap((inner) => {
          const innerFirst = lineOf(inner.body.start);
          const innerLast = lineOf(inner.body.end);
          // The lines strictly inside the nested body are its own; its opening and closing lines stay with the parent.
          return Array.from({ length: Math.max(0, innerLast - innerFirst - 1) }, (_, offset) => innerFirst + 1 + offset);
        }),
      );
      const own = Array.from({ length: last - first + 1 }, (_, offset) => first + offset).filter((line) => !nested.has(line) && isCode(line));
      if (own.length > max) context.report({ node, messageId: 'long', data: { lines: String(own.length), max: String(max) } });
    };
    return { FunctionDeclaration: check, FunctionExpression: check, ArrowFunctionExpression: check };
  },
};

export default functionLength;
