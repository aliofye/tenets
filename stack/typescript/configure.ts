import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import type { Part } from '../../core/types';
import { linkSettings, referencesIn } from './linkSettings';

const SEED = join(import.meta.dirname, '../..');
/** Where a project finds one of seed's own files. */
const inPackage = (file: string) => `@aliofye/seed/${relative(SEED, file)}`;

const json = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`;

/** Links one settings file to seed's, first making it from `made` when the project has none. Answers with its name when it was there and changed. */
const link = (path: { root: string; file: string }, made: unknown, change: (text: string) => string): string[] => {
  const full = join(path.root, path.file);
  const isThere = existsSync(full);
  const text = isThere ? readFileSync(full, 'utf8') : json(made);
  const linked = change(text);
  if (!isThere || linked !== text) writeFileSync(full, linked);
  return isThere && linked !== text ? [path.file] : [];
};

const lintConfig = (root: string, stack: Part[]): string[] => {
  const files = stack.map(({ folder }) => join(folder, 'lint.json')).filter((file) => existsSync(file));
  const made = { $schema: './node_modules/oxlint/configuration_schema.json', ignorePatterns: ['dist/**', 'build/**'], rules: {} };
  const settings = files.map((file) => `./node_modules/${inPackage(file)}`);
  return link({ root, file: '.oxlintrc.json' }, made, (text) => linkSettings(text, settings, 'first'));
};

/** A new project gets every setting; one that has a config keeps it, made strict. */
const typeConfig = (root: string, stack: Part[]): string[] => {
  const tsconfigs = stack.flatMap(({ tsconfig = {} }) => tsconfig);
  const bases = tsconfigs.flatMap(({ extends: base }) => base ?? []);
  const file = join(root, 'tsconfig.json');
  if (!existsSync(file)) {
    const types = [...new Set(tsconfigs.flatMap(({ types: names = [] }) => names))];
    const extended = [inPackage(join(import.meta.dirname, 'types.json')), ...bases, inPackage(join(import.meta.dirname, 'strict.json'))];
    writeFileSync(file, json({ extends: extended, compilerOptions: { types }, exclude: ['node_modules', 'dist', 'build'] }));
    return [];
  }
  const parts = referencesIn(readFileSync(file, 'utf8'));
  const strict = inPackage(join(import.meta.dirname, 'strict.json'));
  return (parts.length > 0 ? parts : ['tsconfig.json']).flatMap((part) => link({ root, file: part }, {}, (text) => linkSettings(text, [strict], 'last')));
};

/** Has the lint and TypeScript configs use seed's settings, so that a new version of seed brings the project its rules. */
export const configure = (root: string, stack: Part[]): string[] => [...lintConfig(root, stack), ...typeConfig(root, stack)];
