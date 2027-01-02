import type { Node } from 'oxc-parser';
import { PACKS } from './configFile';
import { cut, edited, importsIn, keyOf, nodesIn, optionIn, optionValue, propertiesOf, sourceOf } from './configSource';
import type { Edit, Source } from './configSource';

/** The names that are used, other than where they are imported or only name a property. */
const usedIn = ({ program }: Source): Set<string> => {
  const lines = program.body.filter(({ type }) => type !== 'ImportDeclaration').flatMap(nodesIn);
  const labels = new Set<Node>(
    lines.flatMap((node) => {
      if (node.type === 'Property' && !node.shorthand && !node.computed) {
        return [node.key];
      }
      return node.type === 'MemberExpression' && !node.computed ? [node.property] : [];
    }),
  );
  return new Set(lines.flatMap((node) => (node.type === 'Identifier' && !labels.has(node) ? [node.name] : [])));
};

/** The text without the imports of these names that nothing uses any more. */
const withoutImports = (text: string, names: string[]): string => {
  const source = sourceOf(text);
  if (!source) {
    return text;
  }
  const used = usedIn(source);
  const isGone = (name: string) => names.includes(name) && !used.has(name);
  const edits = importsIn(source).flatMap((line): Edit[] => {
    const gone = line.specifiers.filter(({ local }) => isGone(local.name));
    return gone.length > 0 && gone.length === line.specifiers.length ? [cut(source, line)] : gone.map((one) => cut(source, one));
  });
  return edited(text, edits);
};

/** The text without these parts, and without what was imported only for them. */
const without = (source: Source, parts: Node[], names: string[] = []): string => {
  const inThem = parts.flatMap(nodesIn).flatMap((node) => (node.type === 'Identifier' ? [node.name] : []));
  const text = edited(
    source.text,
    parts.map((part) => cut(source, part)),
  );
  return withoutImports(text, [...names, ...inThem]);
};

/** What the config calls a pack of Tenets, or nothing when it has none of that name: a pack of the project's own may have it. */
const localName = (source: Source, pack: string): string | undefined =>
  importsIn(source)
    .filter(({ source: from }) => from.value === PACKS)
    .flatMap(({ specifiers }) => specifiers)
    .flatMap((one) => {
      if (one.type === 'ImportNamespaceSpecifier') {
        return [`${one.local.name}.${pack}`];
      }
      return one.type === 'ImportSpecifier' && one.imported.type === 'Identifier' && one.imported.name === pack ? [one.local.name] : [];
    })
    .at(0);

/** The rules about tenets that are gone. One the project has made itself by that id stays. */
const rulesOf = (source: Source, isGone: (id: string) => boolean): Node[] => {
  const own = new Set(
    nodesIn(source.program).flatMap((node) => (node.type === 'Property' && keyOf(node) === 'id' && node.value.type === 'Literal' ? [node.value.value] : [])),
  );
  const rules = optionValue(source, 'rules');
  if (rules?.type !== 'ObjectExpression') {
    return [];
  }
  return propertiesOf(rules).filter((rule) => {
    const id = keyOf(rule);
    return id !== undefined && !own.has(id) && isGone(id);
  });
};

type Change = (source: Source) => string;

/** Takes a pack out, with the rules about its tenets. */
export const dropPack =
  (pack: string): Change =>
  (source) => {
    const local = localName(source, pack);
    const list = optionValue(source, 'packs');
    if (local === undefined) {
      return source.text;
    }
    const calls = list?.type === 'ArrayExpression' ? list.elements : [];
    const isIt = (node: Node | null): node is Node => node?.type === 'CallExpression' && source.text.slice(node.callee.start, node.callee.end) === local;
    return without(source, [...calls.filter((node) => isIt(node)), ...rulesOf(source, (id) => id.startsWith(`${pack}/`))], [local]);
  };

export const dropRules =
  (ids: string[]): Change =>
  (source) =>
    without(
      source,
      rulesOf(source, (id) => ids.includes(id)),
    );

/** Takes out which files are let past these tenets, and the rule when that is all it says. */
export const dropIgnores =
  (ids: string[]): Change =>
  (source) => {
    const parts = rulesOf(source, (id) => ids.includes(id)).flatMap((rule) => {
      const said = rule.type === 'Property' && rule.value.type === 'ObjectExpression' ? propertiesOf(rule.value) : [];
      const ignores = said.find((one) => keyOf(one) === 'ignores');
      if (!ignores) {
        return [];
      }
      return said.length === 1 ? [rule] : [ignores];
    });
    return without(source, parts);
  };

export const dropOption =
  (name: string): Change =>
  (source) => {
    const option = optionIn(source, name);
    return option ? without(source, [option]) : source.text;
  };

/** Gives the rules about these tenets the ids those have now, unless there is a rule by that id already. */
export const renameRules =
  (names: Record<string, string>): Change =>
  (source) => {
    const rules = optionValue(source, 'rules');
    if (rules?.type !== 'ObjectExpression') {
      return source.text;
    }
    const all = propertiesOf(rules);
    const edits = all.flatMap(({ key, ...rule }) => {
      const now = names[keyOf({ key, ...rule }) ?? ''];
      return now === undefined || all.some((one) => keyOf(one) === now) ? [] : [{ start: key.start + 1, end: key.end - 1, text: now }];
    });
    return edited(source.text, edits);
  };

/** What these changes make of a config, one after the other. One that cannot be read, before or after, stays as it was. */
export const changed = (text: string, changes: Change[]): string => {
  const now = changes.reduce((found, change) => {
    const source = sourceOf(found);
    return source ? change(source) : found;
  }, text);
  return sourceOf(now) ? now : text;
};
