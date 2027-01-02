import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { BASELINE } from '../../engine/baseline';
import { ignoredIn } from '../../engine/project';
import type { Project, Tool } from '../../engine/types';
import { runBun } from './runBun';

/** What says how a project is laid out: Bun reads each of these. */
const OTHERS = ['.prettierrc', '.prettierrc.json', '.prettierrc.js', 'prettier.config.js', 'prettier.config.ts'];
const isSet = ({ read }: Project['repo']): boolean => /^\[fmt\]/m.test(read('bunfig.toml') ?? '') || OTHERS.some((name) => read(name) !== null);
/** Left out until a project says how it wants them. */
const TEXTS = ['!**/*.md', '!**/*.css'];

const FMT = ['fmt', '--no-script'];

/** Everything but what a tool or Tenets itself wrote, whichever settings the project has. */
const filesOf = (project: Project): string[] => [
  '.',
  ...(isSet(project.repo) ? [] : TEXTS),
  `!${BASELINE}`,
  ...ignoredIn(project).map((folder) => `!**/${folder}/**`),
];

export const fmt: Tool = {
  name: 'bun fmt',
  job: 'format',
  fix: (project, files) => ['bun', ...FMT, ...(files ?? filesOf(project))],
  finds: async (project) => {
    const { ok, said } = await runBun([...FMT, '--list-different', ...filesOf(project)], project.repo.root);
    if (ok) {
      return [];
    }
    const files = said.split('\n').filter((line) => existsSync(join(project.repo.root, line)));
    return files.length > 0 ? files.map((file) => ({ file, says: 'is not laid out as the rest' })) : [{ says: said }];
  },
};
