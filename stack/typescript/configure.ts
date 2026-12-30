import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { toolFoldersIn } from '../../core/toolFolders';
import type { Base } from '../../core/types';
import { leaveOut } from './leaveOut';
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

const lintConfig = (root: string, stack: Base[]): string[] => {
  const files = stack.map(({ folder }) => join(folder, 'lint.json')).filter((file) => existsSync(file));
  const made = { $schema: './node_modules/oxlint/configuration_schema.json', ignorePatterns: ['dist/**', 'build/**'], rules: {} };
  const settings = files.map((file) => `./node_modules/${inPackage(file)}`);
  return link({ root, file: '.oxlintrc.json' }, made, (text) => linkSettings(text, settings, 'first'));
};

/** The project's config keeps its own settings, and is made strict. */
const typeConfig = (root: string): string[] => {
  const parts = referencesIn(readFileSync(join(root, 'tsconfig.json'), 'utf8'));
  const strict = inPackage(join(import.meta.dirname, 'strict.json'));
  return (parts.length > 0 ? parts : ['tsconfig.json']).flatMap((part) => link({ root, file: part }, {}, (text) => linkSettings(text, [strict], 'last')));
};

/** Has the lint and TypeScript configs use seed's settings, so that a new version of seed brings the project its rules. */
export const configure = (root: string, stack: Base[]): string[] => {
  const linked = [...lintConfig(root, stack), ...typeConfig(root)];
  leaveOut(root, toolFoldersIn(root, stack));
  return linked;
};
