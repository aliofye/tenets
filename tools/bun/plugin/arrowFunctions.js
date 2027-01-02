// Functions are const arrow functions: `const name = (…) => {}`. A generator stays `function*`, since JavaScript has
// no arrow generator, and so does a function that reads `this` or `arguments`, which an arrow would change,
// or one with overloads or an `asserts` type.
// The linter's `func-style` can require expressions but not arrows, and can't fix, so this rule does both.

const OWN_SCOPE = new Set(['FunctionDeclaration', 'FunctionExpression']);

/** Whether the function itself reads `this`, `arguments` or `new.target`, or says what its `this` is; a nested `function` has its own, so it doesn't count. */
const readsOwnThis = (node) => {
  if (!node || typeof node !== 'object') return false;
  if (Array.isArray(node)) return node.some(readsOwnThis);
  if (
    node.type === 'ThisExpression' ||
    (node.type === 'MetaProperty' && node.meta.name === 'new') ||
    (node.type === 'Identifier' && (node.name === 'arguments' || node.name === 'this'))
  )
    return true;
  if (OWN_SCOPE.has(node.type)) return false;
  return Object.entries(node).some(([key, value]) => key !== 'parent' && readsOwnThis(value));
};

/** `<T>` reads as JSX in a .tsx file; `<T,>` doesn't. */
const typeParams = (node, text, tsx) => {
  const { typeParameters } = node;
  if (!typeParameters) return '';
  const own = text.slice(typeParameters.start, typeParameters.end);
  const one = typeParameters.params.length === 1 && !typeParameters.params[0].constraint && !typeParameters.params[0].default;
  return tsx && one ? own.replace(/,?\s*>$/, ',>') : own;
};

/** The arrow's head: `async <T,>(a: A): R =>`, from the function's own text after its name. */
const arrowHead = (node, text, tsx) => {
  const from = node.typeParameters ? node.typeParameters.end : (node.id?.end ?? node.start);
  const rest = text.slice(from, node.body.start).trim();
  const params = rest.slice(rest.indexOf('('));
  return `${node.async ? 'async ' : ''}${typeParams(node, text, tsx)}${params} =>`;
};

/** `asserts value is T`: TypeScript takes such a call only of a name whose type is written out. */
const asserts = ({ returnType }) => returnType?.typeAnnotation.type === 'TSTypePredicate' && returnType.typeAnnotation.asserts;

/** Whether the function has overloads, which an arrow cannot have: the signature is right before it. */
const isOverloaded = (node) => {
  const isExported = node.parent?.type.startsWith('Export') === true;
  const statement = isExported ? node.parent : node;
  const all = statement.parent?.body ?? statement.parent?.consequent; // A `case` keeps what it holds elsewhere.
  const before = Array.isArray(all) ? all[all.indexOf(statement) - 1] : undefined;
  const signature = before?.declaration ?? before;
  return signature?.type === 'TSDeclareFunction' && signature.id?.name === node.id?.name;
};

/** Where an arrow has to be in brackets to stay one thing. */
const NEEDS_BRACKETS = new Set([
  'LogicalExpression',
  'BinaryExpression',
  'UnaryExpression',
  'TSAsExpression',
  'TSSatisfiesExpression',
  'TSNonNullExpression',
  'MemberExpression',
  'TaggedTemplateExpression',
]);
const needsBrackets = (node, { parent } = node) => {
  if (NEEDS_BRACKETS.has(parent.type)) return true;
  return (parent.type === 'CallExpression' && parent.callee === node) || (parent.type === 'ConditionalExpression' && parent.test === node);
};

const convertible = (node) => !node.generator && !readsOwnThis(node.params) && !readsOwnThis(node.body) && !asserts(node) && !isOverloaded(node);

const arrowFunctions = {
  meta: {
    type: 'suggestion',
    fixable: 'code',
    messages: { arrow: 'Write functions as const arrow functions: `const name = (…) => {}`.' },
  },
  create(context) {
    const { text } = context.sourceCode;
    const tsx = context.filename.endsWith('.tsx');
    return {
      FunctionDeclaration(node) {
        if (!node.id || !node.body || !convertible(node)) return;
        const byDefault = node.parent?.type === 'ExportDefaultDeclaration';
        context.report({
          node: node.id,
          messageId: 'arrow',
          fix: (fixer) => [
            // `export default const` is no JavaScript: a default export names the function on a line of its own.
            fixer.replaceTextRange([byDefault ? node.parent.start : node.start, node.body.start], `const ${node.id.name} = ${arrowHead(node, text, tsx)} `),
            fixer.insertTextAfterRange([node.end, node.end], byDefault ? `;\n\nexport default ${node.id.name};` : ';'),
          ],
        });
      },
      FunctionExpression(node) {
        // Object and class methods (`create(context) {}`) are method syntax, not a function expression to rewrite.
        if (node.parent?.type === 'Property' && (node.parent.method || node.parent.kind !== 'init')) return;
        if (node.parent?.type === 'MethodDefinition' || node.parent?.type === 'TSAbstractMethodDefinition') return;
        // `new` takes no arrow.
        if (!convertible(node) || node.parent?.type === 'NewExpression') return;
        const isBare = needsBrackets(node) && !(/\(\s*$/.test(text.slice(0, node.start)) && /^\s*\)/.test(text.slice(node.end)));
        context.report({
          node,
          messageId: 'arrow',
          fix: (fixer) => [
            fixer.replaceTextRange([node.start, node.body.start], `${isBare ? '(' : ''}${arrowHead(node, text, tsx)} `),
            ...(isBare ? [fixer.insertTextAfterRange([node.end, node.end], ')')] : []),
          ],
        });
      },
    };
  },
};

export default arrowFunctions;
