import { leaveOut } from '../../core/leaveOut';
import { toolFoldersIn } from '../../core/toolFolders';
import type { Base } from '../../core/types';

const CONFIG = 'oxfmt.config.ts';
const OTHER_NAMES = ['.oxfmtrc.json', '.oxfmtrc.jsonc'];

export const oxfmt: Base = {
  name: 'oxfmt',
  about: 'Lays every file out the same',
  job: 'formatting',
  folder: import.meta.dirname,
  tools: ['oxfmt'],
  guards: () => [{ name: 'Formatting', keeps: 'Every file is laid out the same', command: ['oxfmt', '--check'] }],
  format: ['oxfmt'],
  alsoCalled: { [CONFIG]: OTHER_NAMES },
  configure: (root, stack) => {
    leaveOut(root, { files: [CONFIG, ...OTHER_NAMES], key: 'ignorePatterns' }, toolFoldersIn(root, stack));
    return [];
  },
};
