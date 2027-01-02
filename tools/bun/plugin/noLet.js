// Every binding is a const. A value that changes is a new name, a map, a reduce or a small function that returns it.

const noLet = {
  meta: {
    type: 'suggestion',
    messages: { let: 'Use const: give the new value its own name, or compute it with a function that returns it.' },
  },
  create: (context) => ({
    VariableDeclaration: (node) => {
      if (node.kind === 'let' || node.kind === 'var') {
        context.report({ node, messageId: 'let' });
      }
    },
  }),
};

export default noLet;
