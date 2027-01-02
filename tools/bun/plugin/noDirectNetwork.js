import { globalName } from './variables.js';

// The calls that reach over the network by themselves. A method named `fetch`, or a `fetch` that was handed in, is not one.

const OPENS = /^(?:EventSource|WebSocket|XMLHttpRequest)$/;

export default {
  meta: { type: 'problem', messages: { direct: 'This reaches over the network from here. Call what the gateway names for it.' } },
  create: (context) => {
    const nameOf = (node) => globalName(context.sourceCode.getScope(node), node.callee) ?? '';
    return {
      CallExpression: (node) => {
        if (nameOf(node) === 'fetch') {
          context.report({ node, messageId: 'direct' });
        }
      },
      NewExpression: (node) => {
        if (OPENS.test(nameOf(node))) {
          context.report({ node, messageId: 'direct' });
        }
      },
    };
  },
};
