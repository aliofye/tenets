// An effect inside a component mixes what is shown with how it is kept in step with the world outside. In a hook of its
// own it has a name, and the component reads as what it shows.

const isComponent = (name) => /^[A-Z][a-z\d]/.test(name ?? '');

/** The name a function goes by, through `memo(…)` and `forwardRef(…)` too. */
const nameOf = (node) => {
  if (node.id) {
    return node.id.name;
  }
  if (node.parent?.type === 'CallExpression') {
    return nameOf(node.parent);
  }
  return node.parent?.type === 'VariableDeclarator' ? node.parent.id.name : undefined;
};

export default {
  meta: { type: 'suggestion', messages: { inside: 'This effect is inside a component. Move it to a hook named for what it does.' } },
  create: (context) => ({
    CallExpression: (node) => {
      const { callee } = node;
      const name = callee.type === 'MemberExpression' ? callee.property.name : callee.name;
      if (!/^use(?:Layout)?Effect$/.test(name ?? '')) {
        return;
      }
      const around = context.sourceCode.getAncestors(node).findLast(({ type }) => /Function/.test(type));
      if (around && isComponent(nameOf(around))) {
        context.report({ node, messageId: 'inside' });
      }
    },
  }),
};
