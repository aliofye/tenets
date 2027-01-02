// The shape of an object is a `type`. One that adds to what another package or the browser declares has to be an
// `interface`, since only those merge, and the linter's own `consistent-type-definitions` knows no such exception.

/** Whether it is inside `declare global` or `declare module 'name'`. */
const isAugmenting = (node) => {
  if (!node) return false;
  if (node.type === 'TSGlobalDeclaration') return true;
  if (node.type === 'TSModuleDeclaration' && (node.kind === 'global' || node.id.type === 'Literal' || node.id.name === 'global')) return true;
  return isAugmenting(node.parent);
};

/** A file of types with no import or export is a script: what it declares adds to what is there for everyone. */
const isGlobalFile = (context) =>
  /\.d\.[cm]?ts$/.test(context.filename) && !context.sourceCode.ast.body.some(({ type }) => type.startsWith('Import') || type.startsWith('Export'));

/** Only a class or an interface can name its own type `this`. */
const namesItself = (body) => /\bthis\b/.test(body.replaceAll(/\/\*[^]*?\*\/|\/\/.*/g, ''));

/** Whether something else beside it has its name, which it then adds to. */
const isMerging = (node) => {
  const statement = node.parent.type.startsWith('Export') ? node.parent : node;
  const all = statement.parent.body;
  const names = Array.isArray(all) ? all.map((one) => (one.declaration ?? one).id?.name) : [];
  return names.filter((name) => name === node.id.name).length > 1;
};

export default {
  meta: { type: 'suggestion', fixable: 'code', messages: { type: 'Write the shape of an object as a `type`.' } },
  create: (context) => {
    if (isGlobalFile(context)) return {};
    const { text } = context.sourceCode;
    return {
      TSInterfaceDeclaration: (node) => {
        if (isAugmenting(node.parent) || isMerging(node) || namesItself(text.slice(node.body.start, node.body.end))) return;
        const name = text.slice(node.id.start, node.typeParameters?.end ?? node.id.end);
        const others = (node.extends ?? []).map((one) => ` & ${text.slice(one.start, one.end)}`).join('');
        const fix = (fixer) => [
          fixer.replaceTextRange([node.start, node.body.start], `type ${name} = `),
          fixer.insertTextAfterRange([node.end, node.end], `${others};`),
        ];
        // `export default type` is no TypeScript, and a comment in the head would be lost.
        const isFixable = node.parent.type !== 'ExportDefaultDeclaration' && !/\/[*/]/.test(text.slice(node.start, node.body.start));
        context.report({ node: node.id, messageId: 'type', ...(isFixable ? { fix } : {}) });
      },
    };
  },
};
