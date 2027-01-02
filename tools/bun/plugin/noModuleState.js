import { ARRAY_CHANGES, bare, COLLECTION_CHANGES, methodOf, pathOf, targetsOf, variableOf } from './variables.js';

// A value at the top of a module that a function changes is shared by every request, every test and every screen, and
// none of them says so. Filled as the module loads, it never changes after, which is fine. A `WeakMap` only keeps what
// was worked out for an object as long as the object is there.

/** What a name at the top of the module starts as, or nothing for any other. A class there holds its static fields. */
const startOf = (scope, name) => {
  const variable = variableOf(scope, name);
  const [found] = variable?.defs ?? [];
  if (!found || !['module', 'global'].includes(variable.scope.type)) {
    return undefined;
  }
  if (found.type === 'ClassName') {
    return { value: found.node };
  }
  return found.type === 'Variable' ? { value: bare(found.node.init) } : undefined;
};

const keyOf = ({ key }) => key?.name ?? key?.value;

/** What an object or a class of the module's own has under a name. */
const partOf = (value, name) => {
  if (value?.type === 'ObjectExpression') {
    return bare(value.properties.find((one) => keyOf(one) === name)?.value);
  }
  return value?.type === 'ClassDeclaration' ? bare(value.body.body.find((one) => one.static && keyOf(one) === name)?.value) : undefined;
};

/** A list, a Map or a Set of the module's own. A client may have a `set` or a `clear` too, which goes elsewhere. */
const isCollection = (value) => value?.type === 'ArrayExpression' || (value?.type === 'NewExpression' && /^(?:Map|Set|Array)$/.test(value.callee.name));
const isOwn = (value) => isCollection(value) || ['ObjectExpression', 'ClassDeclaration'].includes(value?.type) || value?.regex !== undefined;

const FUNCTION = /Function/;
/** `['a', 'b'].forEach((one) => …)` at the top of a module runs as it loads. */
const runsAtOnce = (fn) =>
  fn.parent?.type === 'CallExpression' && (fn.parent.callee === fn || /^(?:forEach|map|flatMap|filter|reduce)$/.test(methodOf(fn.parent) ?? ''));

export default {
  meta: {
    type: 'problem',
    messages: { shared: '`{{ name }}` is shared by all that use this module. Give it an owner: a function that makes it, or the store.' },
  },
  create: (context) => {
    const look = (node, target, isState) => {
      const { root, path } = pathOf(target);
      const isInside = context.sourceCode.getAncestors(node).some((one) => FUNCTION.test(one.type) && !runsAtOnce(one));
      if (root.type !== 'Identifier' || !isInside) {
        return;
      }
      const start = startOf(context.sourceCode.getScope(node), root.name);
      if (start && isState(start.value, path)) {
        context.report({ node, messageId: 'shared', data: { name: root.name } });
      }
    };
    // A name given a new value is state whatever it held.
    const assigned = (node, target) => {
      look(node, target, (value, path) => path.length === 0 || isOwn(value));
    };
    return {
      AssignmentExpression: (node) => {
        for (const target of targetsOf(node.left)) {
          assigned(node, target);
        }
      },
      UpdateExpression: (node) => {
        assigned(node, node.argument);
      },
      UnaryExpression: (node) => {
        if (node.operator === 'delete') {
          assigned(node, node.argument);
        }
      },
      CallExpression: (node) => {
        const method = methodOf(node);
        if (method === 'assign' && bare(node.callee).object.name === 'Object' && node.arguments[0]) {
          look(node, node.arguments[0], isOwn);
        }
        if (ARRAY_CHANGES.has(method) || COLLECTION_CHANGES.has(method)) {
          look(node, bare(node.callee).object, (value, path) => isCollection(path.reduce((at, name) => partOf(at, name), value)));
        }
      },
    };
  },
};
