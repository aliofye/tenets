import { leaveOut } from '../../core/leaveOut';
import { toolFoldersIn } from '../../core/toolFolders';
import type { Base } from '../../core/types';

const CONFIG = 'knip.jsonc';
const OTHER_NAMES = ['knip.json', 'knip.ts', 'knip.js', 'knip.config.ts', 'knip.config.js', '.knip.json', '.knip.jsonc'];

export const knip: Base = {
  name: 'knip',
  about: 'Finds what nothing uses',
  job: 'unused code',
  folder: import.meta.dirname,
  tools: ['knip'],
  guards: () => [{ name: 'Unused code', keeps: 'Nothing is left behind that nothing uses', command: ['knip', '--no-progress'] }],
  alsoCalled: { [CONFIG]: OTHER_NAMES },
  configure: (root, stack) => {
    leaveOut(root, { files: [CONFIG, ...OTHER_NAMES], key: 'ignore' }, toolFoldersIn(root, stack));
    return [];
  },
};
