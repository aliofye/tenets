// A `break` out of the loop that reads an agent's session leaves without what comes after, and without saying why it
// ended. A `break` that only leaves a `switch` or a loop inside it is fine, and so is any loop that reads no session.

const LEFT_BY_BREAK = new Set(['SwitchStatement', 'ForOfStatement', 'ForInStatement', 'ForStatement', 'WhileStatement', 'DoWhileStatement']);
const READS_RESULT = /\.subtype\b|[!=]==?\s*(?<before>['"`])result\k<before>|(?<after>['"`])result\k<after>\s*[!=]==?|\bcase\s+(?<named>['"`])result\k<named>/;

/** All that a `break` leaves, from the inside out: up to what its label names, or the nearest loop or `switch`. */
const leftBy = (node, label) => {
  const around = node.parent;
  if (!around) {
    return [];
  }
  const isLast = label ? around.type === 'LabeledStatement' && around.label.name === label : LEFT_BY_BREAK.has(around.type);
  return isLast ? [around] : [around, ...leftBy(around, label)];
};

const isQuery = ({ type, callee }) => type === 'CallExpression' && (callee.property?.name ?? callee.name) === 'query';

export default {
  meta: { type: 'problem', messages: { left: 'This leaves the session without saying how it ended. Read it to its end, and then look at the result.' } },
  create: (context) => {
    /** What a name was made with: `query(…)`, for the `session` of `const session = query(…)`. */
    const valueOf = (node, scope = context.sourceCode.getScope(node)) => {
      if (node.type !== 'Identifier' || !scope) {
        return node;
      }
      const variable = scope.set.get(node.name);
      return variable ? (variable.defs[0]?.node.init ?? node) : valueOf(node, scope.upper);
    };
    const isSession = ({ type, await: isAwaited, right, body }) =>
      type === 'ForOfStatement' && isAwaited && (isQuery(valueOf(right)) || READS_RESULT.test(context.sourceCode.getText(body)));
    return {
      BreakStatement: (node) => {
        if (leftBy(node, node.label?.name).some(isSession)) {
          context.report({ node, messageId: 'left' });
        }
      },
    };
  },
};
