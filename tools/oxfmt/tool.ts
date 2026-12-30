import { generatedIn } from '../../engine/project';
import { runTool } from '../../engine/runTool';
import type { Tool } from '../../engine/types';
import { leaveOut } from '../../setup/leaveOut';
import { startSettings } from '../../setup/settingsFile';

const SETTINGS = ['oxfmt.config.ts', '.oxfmtrc.json', '.oxfmtrc.jsonc'];
const START = "export default {\n  ignorePatterns: ['**/*.md', '**/*.css', 'dist', 'build'],\n};\n";

export const oxfmt: Tool = {
  name: 'oxfmt',
  job: 'format',
  runs: ['oxfmt'],
  settings: SETTINGS,
  fix: ['oxfmt'],
  finds: async ({ repo }) => {
    const { ok, said } = await runTool(['oxfmt', '--check'], repo.root);
    const files = [...said.matchAll(/^(\S.*) \(\d+ms\)$/gm)].map(([, file = '']) => ({ file, says: 'is not laid out as the rest' }));
    return ok || files.length > 0 ? files : [{ says: said }];
  },
  configure: (project) => {
    startSettings(project.repo.root, SETTINGS, START);
    leaveOut(project.repo.root, { files: SETTINGS, key: 'ignorePatterns' }, generatedIn(project));
    return [];
  },
};
