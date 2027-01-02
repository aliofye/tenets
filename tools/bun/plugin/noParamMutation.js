import { ARRAY_CHANGES, bare, COLLECTION_CHANGES, methodOf, pathOf, targetsOf, typeAt, typeName, variableOf } from './variables.js';

// Whoever calls a function hands over a value, and still holds it. Changed inside, it is changed for them too, and
// nothing where they call it says so. ESLint's `no-param-reassign` finds `order.total = 1` with its `props` option,
// and not `orders.push(order)`, which does the same.

/** What there is only to be changed: an answer on its way out, an event, a drawing, an element of the page, a tool's config. */
const MADE_TO_CHANGE = new Set(
  `c ctx context req request res response reply headers cookies session params searchParams url formData
   e ev event target currentTarget dataTransfer canvas element el node style classList dataset childNodes current
   ws socket draft config tree`.split(/\s+/),
);
const TYPES_MADE_TO_CHANGE =
  /^(?:HTML|SVG|CSS|Audio)\w*$|(?:Element|Node|NodeList|NodeListOf|Event|DataTransfer|Headers|Response|Request|Context|Context2D|URL|URLSearchParams|FormData|WebSocket|Session|Draft|SharedValue|Ref|RefObject|MutableRefObject)$/;
/** `router.push('/orders')` goes somewhere, and changes no list. */
const GOES_SOMEWHERE = /(?:router|history|navigat\w*|nav|stream|controller|git)$/i;
/** These hand over a copy, and ask for it to be changed. */
const HANDS_A_DRAFT = /^(?:createSlice|createReducer|produce|immer|mutate)$/;

/** Where in what a function takes a name comes from: `['b']` for `({ b }) => …`, and nothing when that can't be told. */
const pathIn = (pattern, name) => {
  if (pattern?.type === 'AssignmentPattern') {
    return pathIn(pattern.left, name);
  }
  if (pattern?.type === 'Identifier') {
    return pattern.name === name ? [] : undefined;
  }
  if (pattern?.type !== 'ObjectPattern') {
    return undefined;
  }
  const found = pattern.properties
    .filter(({ type }) => type === 'Property')
    .map(({ key, value }) => ({ key, path: pathIn(value, name) }))
    .find(({ path }) => path !== undefined);
  return found && [String(found.key.name ?? found.key.value), ...found.path];
};

const names = (pattern) => targetsOf(pattern).map(({ name }) => name);
const annotationOf = (pattern) => (pattern.type === 'AssignmentPattern' ? pattern.left : pattern).typeAnnotation?.typeAnnotation;

/** `list.reduce((sum, item) => …)` hands its own start on from turn to turn, and nobody else holds it. */
const isAccumulator = ({ parent, params }, pattern) =>
  parent?.type === 'CallExpression' && /^reduce(?:Right)?$/.test(methodOf(parent) ?? '') && params[0] === pattern;

/** Whether a name is what is left of a pattern, `{ id, ...rest }`: a new object or list, made there. */
const isRest = (pattern, name) => {
  if (pattern?.type === 'RestElement') {
    return pattern.argument.name === name;
  }
  if (pattern?.type === 'AssignmentPattern') {
    return isRest(pattern.left, name);
  }
  if (pattern?.type === 'ArrayPattern') {
    return pattern.elements.some((one) => isRest(one, name));
  }
  if (pattern?.type !== 'ObjectPattern') {
    return false;
  }
  return pattern.properties.some((one) => isRest(one.type === 'Property' ? one.value : one, name));
};

const GOES_OVER = /^(?:forEach|map|flatMap|filter|some|every|find|findIndex)$/;
/** These give a new list of the same things. */
const KEEPS_ITEMS = /^(?:filter|slice|toSorted|toReversed|concat)$/;

/** What a list is of: `order.lines` for `order.lines.filter(isOpen)`. */
const listOf = (node) => {
  const at = bare(node);
  return at.type === 'CallExpression' && KEEPS_ITEMS.test(methodOf(at) ?? '') ? listOf(bare(at.callee).object) : at;
};

/** The list a function is handed the things of, one by one: `orders` for `orders.map((order) => …)`. */
const goneOver = ({ parent, params }, pattern) =>
  parent?.type === 'CallExpression' && GOES_OVER.test(methodOf(parent) ?? '') && params[0] === pattern ? listOf(bare(parent.callee).object) : undefined;

/** What a function took under a name. A rest array is made for this call, so nobody else holds it. */
const parameterOf = ({ node: fn }, name, path) => {
  const pattern = fn.params.find((one) => names(one).includes(name));
  if (!pattern || pattern.type === 'RestElement' || (path.length === 0 && isRest(pattern, name))) {
    return undefined;
  }
  return { fn, pattern, name, path: [...(pathIn(pattern, name) ?? ['?']), ...path] };
};

/** What a name was read from: the pattern it is in, what that is read from, and whether it is one of a list of them. */
const readFrom = ({ type, node, parent }, name) => {
  if (type === 'Parameter') {
    const pattern = node.params.find((one) => names(one).includes(name));
    const from = goneOver(node, pattern);
    return from && { pattern, from, isItem: true };
  }
  if (type !== 'Variable' || parent?.kind !== 'const') {
    return undefined;
  }
  const isItem = parent.parent?.type === 'ForOfStatement' && parent.parent.left === parent;
  return { pattern: node.id, from: bare(isItem ? parent.parent.right : node.init), isItem };
};

/** What a function took, where a name stands for a part of it: itself, or read from it into a `const`, a loop or a callback. */
const takenBy = (scope, name, path, seen = []) => {
  const variable = variableOf(scope, name);
  const [found] = variable?.defs ?? [];
  // Two names each read from the other is a mistake the types report. Here it would never end.
  if (!found || seen.includes(variable)) {
    return undefined;
  }
  const read = readFrom(found, name);
  if (!read) {
    return found.type === 'Parameter' ? parameterOf(found, name, path) : undefined;
  }
  if (!read.from || (path.length === 0 && isRest(read.pattern, name))) {
    return undefined;
  }
  const start = pathOf(read.from);
  if (start.root.type !== 'Identifier') {
    return undefined;
  }
  const way = [...start.path, ...(read.isItem ? ['?'] : []), ...(pathIn(read.pattern, name) ?? ['?']), ...path];
  return takenBy(found.type === 'Parameter' ? variable.scope.upper : variable.scope, start.root.name, way, [...seen, variable]);
};

/** What is there to be changed by its name or its type, a function's own accumulator, or a part of the page. */
const mayChange = (context, { fn, pattern, name, path }) => {
  const annotation = annotationOf(pattern);
  const types = [...path.map((_, index) => typeAt(context.sourceCode.ast, annotation, path.slice(0, index))), typeAt(context.sourceCode.ast, annotation, path)];
  const all = [...types, path.includes('?') ? annotation?.elementType : undefined];
  return [name, ...path].some((one) => MADE_TO_CHANGE.has(one)) || all.some((one) => TYPES_MADE_TO_CHANGE.test(typeName(one))) || isAccumulator(fn, pattern);
};

const isDraft = (context, node) =>
  context.sourceCode.getAncestors(node).some((one) => one.type === 'CallExpression' && HANDS_A_DRAFT.test(methodOf(one) ?? one.callee.name));

/** Whether a call changes the list, Map or Set it is made on. Much else has a `set` or an `add`, so there the type has to say so. */
const changes = (method, type, last) => {
  if (COLLECTION_CHANGES.has(method)) {
    return /^(?:Map|Set)$/.test(typeName(type));
  }
  if (method === 'fill') {
    return typeName(type) === 'Array';
  }
  return ARRAY_CHANGES.has(method) && !GOES_SOMEWHERE.test(last);
};

export default {
  meta: { type: 'problem', messages: { changed: '`{{ name }}` was handed in, so this changes it for whoever called. Return a new value instead.' } },
  create: (context) => {
    /** `method` is the one called on the target, for a call. */
    const look = (node, target, method) => {
      const { root, path } = pathOf(target);
      if (root.type !== 'Identifier' || MADE_TO_CHANGE.has(root.name)) {
        return;
      }
      const taken = takenBy(context.sourceCode.getScope(node), root.name, path);
      if (!taken || mayChange(context, taken) || isDraft(context, node)) {
        return;
      }
      const type = typeAt(context.sourceCode.ast, annotationOf(taken.pattern), taken.path);
      if (method === undefined || changes(method, type, path.at(-1) ?? root.name)) {
        context.report({ node, messageId: 'changed', data: { name: root.name } });
      }
    };
    const assigned = (node, target) => {
      const at = bare(target);
      if (at.type === 'MemberExpression' && !MADE_TO_CHANGE.has(pathOf(at).path.at(-1))) {
        look(node, at.object);
      }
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
        const [method, [first]] = [methodOf(node), node.arguments];
        if (method === 'assign' && bare(node.callee).object.name === 'Object' && first && first.type !== 'SpreadElement') {
          look(node, first);
        }
        const takesNothing = method === 'push' || method === 'unshift';
        if (method === undefined || (takesNothing && !first)) {
          return;
        }
        if (method === 'fill' || ARRAY_CHANGES.has(method) || COLLECTION_CHANGES.has(method)) {
          look(node, bare(node.callee).object, method);
        }
      },
    };
  },
};
