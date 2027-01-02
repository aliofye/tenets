// What an effect begins outlives the component unless the effect returns a function that undoes it. A listener, a timer
// or an observer then holds on to a page nobody is on. The rule asks only whether anything is returned. A listener that
// a signal ends, or that hears one event, needs no more.

const isFunction = (node) => node?.type === 'ArrowFunctionExpression' || node?.type === 'FunctionExpression';
/** What is there as long as the page is. A listener on an element goes with the element. */
const LASTING = new Set(['window', 'document', 'globalThis', 'visualViewport', 'navigator', 'screen']);
const nameOf = (callee) => (callee.type === 'MemberExpression' ? callee.property.name : callee.name);

const begins = ({ callee }) => {
  const name = nameOf(callee);
  if (name === 'addEventListener') {
    return callee.type !== 'MemberExpression' || LASTING.has(callee.object.name);
  }
  return name === 'setInterval' || name === 'observe';
};

const endsItself = (node) =>
  node.arguments.some((option) => option.type === 'ObjectExpression' && option.properties.some(({ key }) => key?.name === 'signal' || key?.name === 'once'));

export default {
  meta: { type: 'problem', messages: { kept: 'This outlives the component. Return a function from the effect that undoes it.' } },
  create: (context) => {
    /** The functions around the place we are at, innermost last. */
    const around = [];
    const enter = (node) => {
      const isEffect =
        node.parent.type === 'CallExpression' && /^use(?:Layout)?Effect$/.test(nameOf(node.parent.callee) ?? '') && node.parent.arguments[0] === node;
      around.push({ isEffect, begun: [], returns: isFunction(node) && node.body.type !== 'BlockStatement' });
    };
    const leave = () => {
      const { isEffect, begun, returns } = around.pop();
      if (isEffect && !returns) {
        for (const node of begun) {
          context.report({ node, messageId: 'kept' });
        }
      }
    };
    return {
      ArrowFunctionExpression: enter,
      FunctionExpression: enter,
      FunctionDeclaration: enter,
      'ArrowFunctionExpression:exit': leave,
      'FunctionExpression:exit': leave,
      'FunctionDeclaration:exit': leave,
      ReturnStatement: ({ argument }) => {
        if (argument && around.length > 0) {
          around.at(-1).returns = true;
        }
      },
      CallExpression: (node) => {
        if (begins(node) && !endsItself(node)) {
          around.at(-1)?.begun.push(node);
        }
      },
    };
  },
};
