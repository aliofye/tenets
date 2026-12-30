import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { leaveOut } from '../../core/leaveOut';
import { linkSettings } from '../../core/linkSettings';
import { changeSettings, inPackage } from '../../core/settingsFile';
import { toolFoldersIn } from '../../core/toolFolders';
import type { Base } from '../../core/types';

const CONFIG = '.oxlintrc.json';
const MADE = { $schema: './node_modules/oxlint/configuration_schema.json', ignorePatterns: ['dist/**', 'build/**'], rules: {} };

/** The rules for each part of the stack that has some, in rules/. */
const rulesFor = (stack: Base[]): string[] => stack.map(({ name }) => join(import.meta.dirname, 'rules', `${name}.json`)).filter((file) => existsSync(file));

export const oxlint: Base = {
  name: 'oxlint',
  about: 'Finds code that breaks the rules',
  job: 'lint',
  folder: import.meta.dirname,
  tools: ['oxlint', 'oxlint-tsgolint'],
  guards: () => [
    {
      name: 'Lint',
      keeps: 'Code is small, plain and written one way',
      command: ['oxlint', '--type-aware', '--report-unused-disable-directives-severity=error'],
    },
  ],
  configure: (root, stack) => {
    const settings = rulesFor(stack).map((file) => `./node_modules/${inPackage(file)}`);
    const changed = changeSettings({ root, file: CONFIG }, MADE, (text) => linkSettings(text, settings, 'first'));
    leaveOut(root, { files: [CONFIG], key: 'ignorePatterns' }, toolFoldersIn(root, stack));
    return changed;
  },
};
