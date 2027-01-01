import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { writeGuides } from '../engine/guide';
import { isUsed, loadProject, projectOf, withNeeds } from '../engine/project';
import { diskOf } from '../engine/repo';
import type { Pack, Project, Repo } from '../engine/types';
import { ALWAYS, PACKS } from '../packs/all';
import { tellAgents } from './agents';
import { addToConfig } from './configFile';
import { addToHusky, hasHusky } from './husky';
import { addScripts, install, run, startPackage } from './install';
import { linkSkills } from './skills';
import { withTables } from './tomlFile';

/** Makes the folder a git repo of its own, as the hooks and the checks need. */
const inGit = (root: string) => {
  const top = spawnSync('git', ['rev-parse', '--show-toplevel'], { cwd: root, encoding: 'utf8' });
  if (top.status !== 0) run(['git', 'init', '-q'], root);
  else if (top.stdout.trim() !== realpathSync(root)) throw new Error(`${root} is inside another git repo: run this at its top`);
};

/** Copies a folder of `.txt` files in, without that ending, and answers with the ones the project has already, by any of the names in `alike`, which stay as they are. */
const copyMissing = (from: string, root: string, alike: string[][]): string[] => {
  if (!existsSync(from)) return [];
  const files = readdirSync(from, { recursive: true, encoding: 'utf8' }).filter((file) => file.endsWith('.txt'));
  return files.flatMap((file) => {
    const name = file.replace(/\.txt$/, '');
    const target = join(root, name);
    if (name.startsWith('.githooks/') && hasHusky(root)) {
      addToHusky(root, basename(name), readFileSync(join(from, file), 'utf8'));
      return [];
    }
    const there = [...(alike.find((names) => names.includes(name)) ?? []).filter((one) => one !== name), name].find((one) => existsSync(join(root, one)));
    if (there === name && name.endsWith('.toml')) {
      writeFileSync(target, withTables(readFileSync(target, 'utf8'), readFileSync(join(from, file), 'utf8')));
      return [];
    }
    if (there) return [there];
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, readFileSync(join(from, file)), { mode: name.startsWith('.githooks/') ? 0o755 : 0o644 });
    return [];
  });
};

/** Turns the hooks on, unless the project has its own somewhere else. */
const hooksOn = (root: string) => {
  if (hasHusky(root)) return console.log("The checks run from Husky's hooks, after what those run already");
  const set = spawnSync('git', ['config', 'core.hooksPath'], { cwd: root, encoding: 'utf8' }).stdout.trim();
  if (set && set !== '.githooks') console.log(`The git hooks stay in ${set}, which this project had already: call \`tenets check\` from there`);
  else run(['git', 'config', 'core.hooksPath', '.githooks'], root);
  return undefined;
};

const configure = (project: Project): string[] => project.tools.flatMap((tool) => tool.configure?.(project) ?? []);

/** Points the project's settings, its agents and their skills at the ones here. Answers with the settings files that changed. */
export const link = (project: Project): string[] => {
  writeGuides(project);
  tellAgents(project);
  linkSkills(project.repo.root, project.packs);
  return configure(project);
};

/** The name a pack is imported by: `react-web`, or `reactWeb`. */
const importName = (name: string): string => name.replace(/-(\w)/g, (_, letter: string) => letter.toUpperCase());

/** The packs of these names. */
export const packsNamed = (names: string[]): Pack[] =>
  names.map((name) => {
    const make = PACKS[importName(name)];
    if (!make)
      throw new Error(
        `Tenets has no pack "${name}". It has ${Object.values(PACKS)
          .map((one) => one().name)
          .join(', ')}.`,
      );
    return make();
  });

/** The packs for tools the project uses that aren't among these. */
export const unlisted = (read: Repo['read'], packs: Pack[]): Pack[] =>
  Object.values(PACKS)
    .map((make) => make())
    .filter((pack) => !packs.some(({ name }) => name === pack.name) && isUsed(read, pack));

/** The project with these packs, before its tenets.config.ts can be read: that needs Tenets installed. */
const plannedProject = (root: string, packs: Pack[]) => projectOf(diskOf(root), { packs }, ALWAYS);

/**
 * Gives the project in `root` what these packs bring. Files that are there stay, but for settings, which are linked to
 * Tenets'. Answers with the files it left as they were.
 */
export const plant = async (root: string, asked: string[], fresh: boolean): Promise<string[]> => {
  const named = packsNamed(asked);
  mkdirSync(root, { recursive: true });
  if (fresh && readdirSync(root).some((file) => file !== '.git'))
    throw new Error(`${root} has files in it already: go there and run \`tenets add ${asked.join(' ')}\``);
  inGit(root);
  const found = fresh ? [] : unlisted(diskOf(root).read, withNeeds(named));
  if (found.length > 0) console.log(`This project uses ${found.map(({ name }) => name).join(' and ')} too, so those come along`);
  const packs = [...named, ...found];
  addToConfig(
    root,
    packs.map(({ name }) => importName(name)),
  );
  const planned = plannedProject(root, packs);
  const { packs: all, tools } = planned;
  const alike = tools.map(({ settings = [] }) => settings);
  const kept = all.flatMap(({ directory }) => (directory === undefined ? [] : copyMissing(join(directory, 'files'), root, alike)));
  startPackage(root);
  addScripts(root, tools);
  // Before installing, which links the settings by itself and would leave nothing to tell of.
  const linked = configure(planned);
  install(root, tools);
  hooksOn(root);
  link(await loadProject(root, ALWAYS));
  if (linked.length > 0) console.log(`Now use Tenets' settings under their own: ${linked.join(', ')}`);
  return kept;
};
