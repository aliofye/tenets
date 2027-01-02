// What the rules about changed values share: where a chain of reads starts, what that name stands for, and its type as written.

const WRAPPED = new Set(['ChainExpression', 'TSNonNullExpression', 'TSAsExpression', 'TSSatisfiesExpression']);
export const bare = (node) => (node && WRAPPED.has(node.type) ? bare(node.expression) : node);

/** The name of a member, unless it is worked out: `push` for both `all.push` and `all['push']`. */
const memberName = ({ property, computed }) => (computed ? property.value : property.name);

/** `order.items[0]!.price` starts from `order`, and goes through `items`, a member and `price`. */
export const pathOf = (node) => {
  const at = bare(node);
  if (at.type !== 'MemberExpression') {
    return { root: at, path: [] };
  }
  const { root, path } = pathOf(at.object);
  return { root, path: [...path, String(memberName(at) ?? '')] };
};

/** The variable a name stands for, where it is used. */
export const variableOf = (scope, name) => (scope === null || scope === undefined ? undefined : (scope.set.get(name) ?? variableOf(scope.upper, name)));

/** Whether a name is the platform's own, and nothing in the file has taken it. */
const isGlobal = (scope, name) => (variableOf(scope, name)?.defs.length ?? 0) === 0;

/** `globalThis.crypto.randomUUID` and `window.fetch` as they are called without what holds them, or nothing when the file has its own. */
export const globalName = (scope, node) => {
  const { root, path } = pathOf(node);
  if (root.type !== 'Identifier' || !isGlobal(scope, root.name)) {
    return undefined;
  }
  const all = [root.name, ...path];
  return (/^(?:globalThis|window|self)$/.test(root.name) ? all.slice(1) : all).join('.');
};

/** Those that change an array, and nothing else has. */
export const ARRAY_CHANGES = new Set(['push', 'pop', 'shift', 'unshift', 'splice', 'sort', 'reverse', 'copyWithin']);
/** Those that change a Map or a Set. A database, a cache and a client have some of the same names. */
export const COLLECTION_CHANGES = new Set(['set', 'add', 'delete', 'clear']);

/** The name of the method a call calls. */
export const methodOf = ({ callee }) => {
  const called = bare(callee);
  return called.type === 'MemberExpression' ? memberName(called) : undefined;
};

/** Each place an assignment writes to: `[a.one, a.two] = …` writes to two. */
export const targetsOf = (node) => {
  if (!node) {
    return [];
  }
  if (node.type === 'ArrayPattern') {
    return node.elements.flatMap(targetsOf);
  }
  if (node.type === 'ObjectPattern') {
    return node.properties.flatMap((one) => targetsOf(one.type === 'Property' ? one.value : one.argument));
  }
  if (node.type === 'AssignmentPattern') {
    return targetsOf(node.left);
  }
  if (node.type === 'RestElement') {
    return targetsOf(node.argument);
  }
  return [bare(node)];
};

/** A type without the `null` and `undefined` beside it. */
const present = (type) => {
  if (type?.type !== 'TSUnionType') {
    return type;
  }
  const real = type.types.filter((one) => !['TSNullKeyword', 'TSUndefinedKeyword'].includes(one.type));
  return real.length === 1 ? real[0] : undefined;
};

export const typeName = (type) => {
  const at = present(type);
  if (at?.type === 'TSArrayType') {
    return 'Array';
  }
  return at?.type === 'TSTypeReference' ? (at.typeName.name ?? at.typeName.right?.name ?? '') : '';
};

/** What a type written in this file is made of. */
const membersOf = (program, type) => {
  const at = present(type);
  if (at?.type === 'TSTypeLiteral') {
    return at.members;
  }
  const named = typeName(at);
  const found = program.body
    .map((one) => one.declaration ?? one)
    .find((one) => ['TSTypeAliasDeclaration', 'TSInterfaceDeclaration'].includes(one.type) && one.id.name === named);
  if (found?.type === 'TSInterfaceDeclaration') {
    return found.body.body;
  }
  return found?.typeAnnotation.type === 'TSTypeLiteral' ? found.typeAnnotation.members : [];
};

/** The type at the end of a path, as far as this file says it. */
export const typeAt = (program, type, path) => {
  const [name, ...rest] = path;
  if (name === undefined || !type) {
    return present(type);
  }
  const member = membersOf(program, type).find((one) => one.key?.name === name);
  return typeAt(program, member?.typeAnnotation?.typeAnnotation, rest);
};
