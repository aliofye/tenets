import { dirname, join, normalize } from 'node:path';
import type { Exception, Import, LayerRule } from '../../../core/types';
import { isIn } from './places';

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
  // `@/` stands for the app's own folder, as shadcn and Vite set it up.
  const ownFolder = (spec: string) => spec.replace(/^@\//, `${file.split('/')[0] ?? ''}/`);
  const resolve = ({ spec, ...rest }: ReturnType<typeof statementOf>) => ({ target: normalize(join(dirname(file), spec)), ...rest });
  return [...[...statements, ...dynamic].map(resolve), ...packages.map(({ spec, ...rest }) => ({ target: ownFolder(spec), ...rest }))];
};

type Break = { file: string; target: string; line: string };

/** Each import a rule stops, whatever the exceptions. */
const allBreaks = (rules: LayerRule[], files: string[], read: (file: string) => string): Break[] =>
  files.flatMap((file) => {
    const imports = importsOf(file, read(file));
    return rules
      .filter((rule) => rule.from.test(file))
      .flatMap((rule) =>
        imports
          .filter((imported) => rule.never.test(imported.target) && !rule.unless?.(imported, file))
          .map(({ target, typeOnly }) => ({ file, target, line: `${file} imports ${target}${typeOnly ? ' (types)' : ''}: ${rule.why}` })),
      );
  });

const excuses = ({ file, imports }: Exception, found: Break): boolean => found.file === file && isIn(imports, found.target);

/** Each import that leaves its layer, with the rule it breaks, and each exception that excuses nothing any more. */
export const layerBreaks = (rules: LayerRule[], files: string[], read: (file: string) => string, exceptions: Exception[] = []): string[] => {
  const breaks = allBreaks(rules, files, read);
  const unused = exceptions.filter((exception) => !breaks.some((found) => excuses(exception, found)));
  return [
    ...breaks.filter((found) => !exceptions.some((exception) => excuses(exception, found))).map(({ line }) => line),
    ...unused.map(({ file, imports }) => `${file} needs no exception for ${imports} any more: take it off the list in tenets.config.ts`),
  ];
};

/** The folders whose services a file imports. */
export const serviceAreas = (file: string, source: string): string[] => [
  ...new Set(importsOf(file, source).flatMap(({ target }) => /^server\/(.+)\/\w+Service$/.exec(target)?.[1] ?? [])),
];

/** Modules in the `shared` folder that not every one of `sides` uses: they belong to the side that does. */
export const oneSided = ({ shared, sides }: { shared: string; sides: string[] }, files: string[], read: (file: string) => string): string[] => {
  const usedBy = (side: string, target: string) =>
    files.some((file) => file.startsWith(`${side}/`) && importsOf(file, read(file)).some((imported) => imported.target === target));
  return files.filter((file) => file.startsWith(`${shared}/`)).filter((file) => !sides.every((side) => usedBy(side, file.replace(/\.tsx?$/, ''))));
};
