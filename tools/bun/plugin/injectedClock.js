import { globalName, pathOf } from './variables.js';

// A function that asks the time or takes a chance answers differently each time, so a test of it has to fake the
// clock. As the default of a parameter (`now = Date.now()`) it costs whoever calls it nothing, and a test hands in its own.

const HIDDEN = /^(?:Date|Date\.now|performance\.now|Math\.random|Bun\.randomUUIDv[57]|(?:crypto\.)(?:randomUUID|randomBytes|getRandomValues|randomInt))$/;
const FROM_NODE = /^(?:randomUUID|randomBytes|getRandomValues|randomInt)$/;

/** `(now = …) => …`, `given ?? …`, and a clock that is nothing else: `() => Date.now()`. */
const isGivenAway = (context, node) => {
  const path = [...context.sourceCode.getAncestors(node), node];
  return path.some((one, index) => {
    const next = path[index + 1];
    if (one.type === 'AssignmentPattern') {
      return one.right === next;
    }
    if (one.type === 'LogicalExpression') {
      return one.operator === '??' && one.right === next;
    }
    return one.type === 'ArrowFunctionExpression' && one.params.length === 0 && one.body === node && one.parent.type !== 'VariableDeclarator';
  });
};

/** `randomUUID()`, `crypto.randomUUID()` and `nodeCrypto.randomUUID()`, from an import of Node's `crypto`. */
const isImported = (context, callee) => {
  const { root, path } = pathOf(callee);
  const name = path.at(-1) ?? root.name;
  if (root.type !== 'Identifier' || path.length > 1 || !FROM_NODE.test(name)) {
    return false;
  }
  const seen = context.sourceCode.ast.body.filter((one) => one.type === 'ImportDeclaration' && /^(?:node:)?crypto$/.test(one.source.value));
  return seen.some(({ specifiers }) => specifiers.some(({ local }) => local.name === root.name));
};

export default {
  meta: { type: 'problem', messages: { hidden: 'This answers differently each time. Take it as a parameter, which may have this as its default.' } },
  create: (context) => {
    const look = (node) => {
      const isHidden = HIDDEN.test(globalName(context.sourceCode.getScope(node), node.callee) ?? '') || isImported(context, node.callee);
      if (isHidden && !isGivenAway(context, node)) {
        context.report({ node, messageId: 'hidden' });
      }
    };
    return {
      CallExpression: look,
      NewExpression: (node) => {
        if (node.arguments.length === 0) {
          look(node);
        }
      },
    };
  },
};
