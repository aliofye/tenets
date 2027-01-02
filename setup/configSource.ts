import { parseSync } from 'oxc-parser';
import type { Expression, ImportDeclaration, Node, ObjectExpression, ObjectPropertyKind, Program } from 'oxc-parser';

/** A tenets.config.ts as its parser reads it, so that a name in a comment or a text is never taken for code. */
export interface Source {
  text: string;
  program: Program;
}
type Property = Extract<ObjectPropertyKind, { type: 'Property' }>;
export interface Edit {
  start: number;
  end: number;
  text: string;
}

/** What a config says, or nothing when it cannot be read. */
export const sourceOf = (text: string): Source | undefined => {
  const { program, errors } = parseSync('tenets.config.ts', text);
  return errors.length > 0 ? undefined : { text, program };
};

export const edited = (text: string, edits: Edit[]): string =>
  edits.toSorted((one, two) => two.start - one.start).reduce((found, { start, end, text: now }) => `${found.slice(0, start)}${now}${found.slice(end)}`, text);

const isNode = (value: unknown): value is Node => typeof value === 'object' && value !== null && 'type' in value && typeof value.type === 'string';

/** A node and every one in it. */
export const nodesIn = (node: Node): Node[] => [
  node,
  ...Object.values(node)
    .flat()
    .filter((value) => isNode(value))
    .flatMap(nodesIn),
];

/** What stands behind a name, a cast or brackets: the value itself. */
const valueOf = (source: Source, node: Expression): Expression => {
  if (node.type === 'TSSatisfiesExpression' || node.type === 'TSAsExpression' || node.type === 'ParenthesizedExpression') {
    return valueOf(source, node.expression);
  }
  if (node.type !== 'Identifier') {
    return node;
  }
  const named = source.program.body
    .flatMap((line) => (line.type === 'VariableDeclaration' ? line.declarations : []))
    .find(({ id }) => id.type === 'Identifier' && id.name === node.name);
  return named?.init ? valueOf(source, named.init) : node;
};

/** The name of a property, in quotes or not. */
export const keyOf = ({ key }: { key: Node }): string | undefined => {
  if (key.type === 'Identifier') {
    return key.name;
  }
  return key.type === 'Literal' && typeof key.value === 'string' ? key.value : undefined;
};

export const propertiesOf = (node: ObjectExpression): Property[] => node.properties.flatMap((one) => (one.type === 'Property' ? [one] : []));

/** What the config gives by default, with or without `defineTenets` around it. */
const configIn = (source: Source): ObjectExpression | undefined => {
  const given = source.program.body.find((line) => line.type === 'ExportDefaultDeclaration')?.declaration;
  if (!given || given.type === 'FunctionDeclaration' || given.type === 'ClassDeclaration' || given.type === 'TSInterfaceDeclaration') {
    return undefined;
  }
  const value = valueOf(source, given);
  const [first] = value.type === 'CallExpression' ? value.arguments : [value];
  const config = first && first.type !== 'SpreadElement' ? valueOf(source, first) : undefined;
  return config?.type === 'ObjectExpression' ? config : undefined;
};

/** An option of the config, such as `packs`. */
export const optionIn = (source: Source, name: string): Property | undefined => {
  const config = configIn(source);
  return config && propertiesOf(config).find((one) => keyOf(one) === name);
};

/** What an option is, wherever in the file that is written. */
export const optionValue = (source: Source, name: string): Expression | undefined => {
  const option = optionIn(source, name);
  return option && valueOf(source, option.value);
};

export const importsIn = ({ program }: Source): ImportDeclaration[] => program.body.filter((line) => line.type === 'ImportDeclaration');

/** The names a config gives to something, whether imported or its own. */
export const namesIn = (source: Source): string[] => [
  ...importsIn(source).flatMap(({ specifiers }) => specifiers.map(({ local }) => local.name)),
  ...source.program.body.flatMap((line) =>
    line.type === 'VariableDeclaration' ? line.declarations.flatMap(({ id }) => (id.type === 'Identifier' ? [id.name] : [])) : [],
  ),
];

/** An item of a list or an object with its comma, and the comments on the lines above it. */
export const cut = ({ text }: Source, { start, end }: Node): Edit => {
  const [above = ''] = /(?:(?<=\n)[ \t]*\/\/[^\n]*\n)*[ \t]*$/.exec(text.slice(0, start)) ?? [];
  const [after = ''] = /^(?:\s*,)?[ \t]*(?:\/\/[^\r\n]*)?(?:\r?\n)?/.exec(text.slice(end)) ?? [];
  return { start: start - above.length, end: end + after.length, text: '' };
};
