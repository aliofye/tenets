// A style written in the markup is made again on every render, and has no name that says what it is for. A value that is
// worked out while rendering, such as a width, can only be there, so one made of nothing but those is fine.

const isFixed = (node) => node?.type === 'Literal' || (node?.type === 'UnaryExpression' && node.argument.type === 'Literal');

export default {
  meta: { type: 'suggestion', messages: { inline: 'Move this to `StyleSheet.create`, outside the component.' } },
  create: (context) => ({
    'JSXAttribute > JSXExpressionContainer ObjectExpression > Property': (node) => {
      const attribute = context.sourceCode.getAncestors(node).findLast(({ type }) => type === 'JSXAttribute');
      if (/[sS]tyle$/.test(String(attribute?.name.name)) && isFixed(node.value)) {
        context.report({ node, messageId: 'inline' });
      }
    },
  }),
};
