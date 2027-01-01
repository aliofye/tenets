import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { BASELINE } from '../../engine/baseline';
import { ignoredIn } from '../../engine/project';
import type { Project, Tool } from '../../engine/types';
import { addToTable, withTables } from '../../setup/tomlFile';
import { runBun } from './runBun';

const CONFIG = 'bunfig.toml';
/** Bun reads these too, so a project that has one keeps it. */
const OTHERS = ['.prettierrc', '.prettierrc.json', '.prettierrc.js', 'prettier.config.js', 'prettier.config.ts'];
const START = '[fmt]\nignorePatterns = ["**/*.md", "**/*.css"]\n';

const FMT = ['fmt', '--no-script'];

/** Everything but what a tool or Tenets itself wrote, whichever settings the project has. */
const filesOf = (project: Project): string[] => ['.', `!${BASELINE}`, ...ignoredIn(project).map((folder) => `!**/${folder}/**`)];

export const fmt: Tool = {
  name: 'bun fmt',
  job: 'format',
  settings: [CONFIG, ...OTHERS],
  fix: (project, files) => ['bun', ...FMT, ...(files ?? filesOf(project))],
  finds: async (project) => {
    const { ok, said } = await runBun([...FMT, '--list-different', ...filesOf(project)], project.repo.root);
    if (ok) return [];
    const files = said.split('\n').filter((line) => existsSync(join(project.repo.root, line)));
    return files.length > 0 ? files.map((file) => ({ file, says: 'is not laid out as the rest' })) : [{ says: said }];
  },
  configure: (project) => {
    const { root } = project.repo;
    if (OTHERS.some((name) => existsSync(join(root, name)))) return [];
    const file = join(root, CONFIG);
    const text = existsSync(file) ? readFileSync(file, 'utf8') : '';
    const changed = addToTable(withTables(text, START), { table: 'fmt', key: 'ignorePatterns' }, ignoredIn(project));
    if (changed !== text) writeFileSync(file, changed);
    return [];
  },
};
