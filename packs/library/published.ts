import { TESTS } from '../../checks';
import { fileIn } from '../../engine/paths';
import type { Check, Finding } from '../../engine/types';

/** What may stand in a package.json, as far as these checks read it. */
type Manifest = Partial<Record<'name' | 'bin' | 'main' | 'module' | 'private' | 'exports' | 'types' | 'typings' | 'files' | 'dependencies', unknown>>;

/** What has to be there once in the whole app. */
const HOSTS = new Set(['react', 'react-dom', 'react-native', 'vue', 'svelte', 'solid-js', '@angular/core']);

const manifestOf = (text: string): Manifest => {
  // The examples mark a wrong line, and a comment is no JSON.
  const parsed: unknown = JSON.parse(text.replaceAll(/(?:\/\/)?\s*✗.*$/gm, ''));
  return typeof parsed === 'object' && parsed !== null ? parsed : {};
};

const isTest = fileIn(TESTS);

interface Published {
  manifest: Manifest;
  text: string;
  folder: string;
  files: string[];
  read: (file: string) => string | null;
}

const isPublished = ({ name, private: isPrivate }: Manifest): boolean => typeof name === 'string' && isPrivate !== true;

/** A check of every package.json that is published, wherever it is. A private one has no one to answer to. */
const published = (problems: (found: Published) => Omit<Finding, 'file'>[]): Check => ({
  finds: ({ files, read, isIgnored }) =>
    files
      .filter((file) => /(?:^|\/)package\.json$/.test(file) && !isIgnored(file) && !isTest(file))
      .flatMap((file) => {
        const text = read(file) ?? '{}';
        const manifest = manifestOf(text);
        const folder = file.replace(/package\.json$/, '');
        return isPublished(manifest) ? problems({ manifest, text, folder, files, read }).map((problem) => ({ file, ...problem })) : [];
      }),
});

/** A package that is only a command has nothing to import. */
const isOnlyCommand = ({ bin, exports, main, module }: Manifest): boolean => bin !== undefined && (exports ?? main ?? module) === undefined;

export const exportsUnlisted = () =>
  published(({ manifest }) => (manifest.exports === undefined && !isOnlyCommand(manifest) ? [{ line: 1, says: 'has no `exports`' }] : []));

export const filesUnlisted = () =>
  published(({ manifest, folder, files }) =>
    manifest.files === undefined && !files.includes(`${folder}.npmignore`) ? [{ line: 1, says: 'has no `files`' }] : [],
  );

/** Where a build says that it writes types. What it writes is seldom in git, so it can't be looked for. */
const BUILDS = [
  'package.json',
  'tsconfig.json',
  'tsconfig.build.json',
  'tsup.config.ts',
  'tsdown.config.ts',
  'build.config.ts',
  'vite.config.ts',
  'rollup.config.js',
];
const WRITES_TYPES = /"(?:declaration|composite)"\s*:\s*true|\bdts\b|\bdeclaration\s*:|--declaration\b/;

export const typesMissing = () =>
  published(({ manifest, folder, files, read }) => {
    const { exports, types, typings } = manifest;
    const isNamed = (types ?? typings) !== undefined || /"types(?:@[^"]*)?":|\.[cm]?tsx?"/.test(JSON.stringify(exports ?? ''));
    const isMade =
      BUILDS.some((name) => WRITES_TYPES.test(read(`${folder}${name}`) ?? '')) || files.some((file) => file.startsWith(folder) && file.endsWith('.d.ts'));
    return isNamed || isMade || isOnlyCommand(manifest) ? [] : [{ line: 1, says: 'names no types, and builds none' }];
  });

export const hostBundled = () =>
  published(({ manifest: { dependencies }, text }) => {
    const lines = text.split('\n');
    const after = lines.findIndex((line) => line.includes('"dependencies"'));
    return Object.keys(dependencies ?? {})
      .filter((name) => HOSTS.has(name))
      .map((name) => ({ line: lines.findIndex((line, index) => index >= after && line.includes(`"${name}"`)) + 1, says: `brings its own ${name}` }));
  });
