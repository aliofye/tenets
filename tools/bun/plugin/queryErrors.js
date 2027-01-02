// A query that failed has no data, just as one that found nothing. Give the missing data an empty stand-in without
// looking at the error, and the page says "nothing here" when it couldn't look. The rule follows what any `use…` hook
// answers with, as most apps wrap `useQuery` in hooks of their own. Handing the whole answer on is fine: whoever gets
// it has the error too. So is `?? null`, which says there is no data rather than that it is empty.

const HANDLED = new Set(['error', 'isError', 'isSuccess', 'status', 'isLoadingError', 'isRefetchError', 'failureReason', 'failureCount']);

/** A hook that asks for data and hands back its error. What a router loads goes to its error page when it fails. */
const isHook = (name) => /^use[A-Z]/.test(name) && !/Suspense|Mutation|Loader|Action|Fetcher/.test(name);

/** `useOrders(…)`, or `orders.useList(…)`, unless its options throw the error to an error boundary. */
const isQuery = (node) => {
  if (node?.type !== 'CallExpression') {
    return false;
  }
  const { callee } = node;
  const name = callee.type === 'MemberExpression' ? callee.property.name : callee.name;
  const throws = node.arguments.some(
    (option) => option.type === 'ObjectExpression' && option.properties.some(({ key, value }) => key?.name === 'throwOnError' && value.value !== false),
  );
  return isHook(name ?? '') && !throws;
};

/** Whether it reads as "there is none": `[]`, `{}`, `0`, `new Map()`, or a constant such as `NO_ORDERS`. */
const isEmpty = (node) =>
  (node.type === 'ArrayExpression' && node.elements.length === 0) ||
  (node.type === 'ObjectExpression' && node.properties.length === 0) ||
  (node.type === 'NewExpression' && node.arguments.length === 0) ||
  (node.type === 'Literal' && node.value === 0) ||
  (node.type === 'Identifier' && /^[A-Z][A-Z\d_]+$/.test(node.name)) ||
  (node.type.startsWith('TS') && node.expression !== undefined && isEmpty(node.expression));

/** What a chain of reads starts from, and the first thing read of it: `orders` and `data`, for `orders.data?.items.length`. */
const startOf = (node, read) => {
  if (node.type === 'ChainExpression') {
    return startOf(node.expression, read);
  }
  if (node.type === 'MemberExpression') {
    return startOf(node.object, node.computed ? undefined : node.property.name);
  }
  if (node.type === 'CallExpression' && node.callee.type === 'MemberExpression' && !isQuery(node)) {
    return startOf(node.callee, read);
  }
  return { from: node, read };
};

const propertiesOf = (pattern) => pattern.properties.filter(({ type }) => type === 'Property');

const queryErrors = {
  meta: {
    type: 'problem',
    messages: { empty: 'When this query fails, its data reads as empty, and nothing here looks at its error. Read `error` too, and show it.' },
  },
  create: (context) => {
    const report = (node) => context.report({ node, messageId: 'empty' });
    const referencesOf = (node, name) =>
      (context.sourceCode.getDeclaredVariables(node).find((variable) => variable.name === name)?.references ?? [])
        .map(({ identifier }) => identifier)
        .filter((identifier) => identifier.parent?.type !== 'VariableDeclarator' || identifier.parent.id !== identifier);

    /** The stand-ins given to what `identifier` names, or to something read of it. */
    const standIns = new Map();

    /** `const { data = [] } = useOrders()`, or `const { data } = useOrders()` with `data ?? []` further on. */
    const checkPattern = (node) => {
      const properties = propertiesOf(node.id);
      if (properties.length < node.id.properties.length || properties.some(({ key }) => HANDLED.has(key.name))) {
        return;
      }
      const value = properties.find(({ key }) => key.name === 'data')?.value;
      if (value?.type === 'AssignmentPattern' && isEmpty(value.right)) {
        report(value);
      }
      if (value?.type !== 'Identifier') {
        return;
      }
      for (const identifier of referencesOf(node, value.name)) {
        if (standIns.has(identifier)) {
          report(standIns.get(identifier).node);
        }
      }
    };

    /** `const orders = useOrders()`, with `orders.data ?? []` further on. */
    const checkName = (node) => {
      const uses = referencesOf(node, node.id.name);
      const reads = uses.map(({ parent }, index) =>
        parent.type === 'MemberExpression' && parent.object === uses[index] && !parent.computed ? parent.property.name : undefined,
      );
      if (reads.some((read) => read === undefined || HANDLED.has(read))) {
        return;
      }
      for (const identifier of uses) {
        if (standIns.get(identifier)?.read === 'data') {
          report(standIns.get(identifier).node);
        }
      }
    };

    const declared = [];
    return {
      VariableDeclarator: (node) => {
        if (isQuery(node.init)) {
          declared.push(node);
        }
      },
      LogicalExpression: (node) => {
        if (node.operator === '&&' || !isEmpty(node.right)) {
          return;
        }
        const { from, read } = startOf(node.left);
        if (from.type === 'Identifier') {
          standIns.set(from, { node, read });
        }
        if (read === 'data' && isQuery(from)) {
          report(node);
        }
      },
      'Program:exit': () => {
        for (const node of declared) {
          if (node.id.type === 'ObjectPattern') {
            checkPattern(node);
          }
          if (node.id.type === 'Identifier') {
            checkName(node);
          }
        }
      },
    };
  },
};

export default queryErrors;
