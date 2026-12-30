import { dirname, join, normalize } from 'node:path';
import type { Import, LayerRule } from '../../../core/types';

/** The modules the rules cover: the source itself, not its tests or their helpers. */
export const isModule = (file: string): boolean => /\.(ts|tsx)$/.test(file) && !/\.test\.tsx?$/.test(file) && !file.includes('__tests__');

/** What an import statement's clause (between `import` and `from`) takes as values: its default, a namespace, and each name not marked `type`. */
const valuesOf = (clause: string, typeOnly: boolean): string[] => {
  if (typeOnly) return [];
  if (!clause.trim()) return ['*'];
  const named = /\{([^}]*)\}/.exec(clause)?.[1] ?? '';
  const outside = clause
    .replace(/\{[^}]*\}/, '')
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => (part.startsWith('*') ? '*' : 'default'));
  const inside = named
    .split(',')
    .map((part) => part.trim())
    .filter((part) => part && !part.startsWith('type '))
    .map((part) => part.split(/\s+as\s+/)[0] ?? part);
  return [...outside, ...inside];
};

/** One import or export statement matched below: its specifier, whether it takes types only, and the values it takes. */
const statementOf = (match: RegExpMatchArray) => {
  const typeOnly = Boolean(match[2]);
  return { spec: match[4] ?? '', typeOnly, values: valuesOf((match[3] ?? '').replace(/\bfrom\s*$/, ''), typeOnly) };
};

/** Every import in a file's source (import and export statements, and dynamic imports), whether it takes types only, and the values it takes. */
const importsOf = (file: string, source: string): Import[] => {
  const statements = [...source.matchAll(/^\s*(import|export)(\s+type)?\b([^;'"]*?)(?:from\s*)?'(\.\.?\/[^']+)'/gm)].map(statementOf);
  const dynamic = [...source.matchAll(/import\(\s*'(\.\.?\/[^']+)'\s*\)/g)].map((match) => ({ spec: match[1] ?? '', typeOnly: false, values: ['*'] }));
  const packages = [...source.matchAll(/^\s*(import|export)(\s+type)?\b([^;'"]*?)\bfrom\s*'([^.'][^']*)'/gm)].map(statementOf);
  const resolve = ({ spec, ...rest }: ReturnType<typeof statementOf>) => ({ target: normalize(join(dirname(file), spec)), ...rest });
  return [...[...statements, ...dynamic].map(resolve), ...packages.map(({ spec, ...rest }) => ({ target: spec, ...rest }))];
};

/** Each import that leaves its layer, with the rule it breaks. */
export const layerBreaks = (rules: LayerRule[], files: string[], read: (file: string) => string): string[] =>
  files.flatMap((file) =>
    rules
      .filter((rule) => rule.from.test(file))
      .flatMap((rule) =>
        importsOf(file, read(file))
          .filter((imported) => rule.never.test(imported.target) && !rule.unless?.(imported, file))
          .map((imported) => `${file} imports ${imported.target}${imported.typeOnly ? ' (types)' : ''}: ${rule.why}`),
      ),
  );

/** Modules in the `shared` folder that not every one of `sides` uses: they belong to the side that does. */
export const oneSided = ({ shared, sides }: { shared: string; sides: string[] }, files: string[], read: (file: string) => string): string[] => {
  const usedBy = (side: string, target: string) =>
    files.some((file) => file.startsWith(`${side}/`) && importsOf(file, read(file)).some((imported) => imported.target === target));
  return files.filter((file) => file.startsWith(`${shared}/`)).filter((file) => !sides.every((side) => usedBy(side, file.replace(/\.tsx?$/, ''))));
};
