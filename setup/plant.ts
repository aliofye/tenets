import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { writeGuides } from '../engine/guide';
import { isUsed, loadProject, projectOf, withNeeds } from '../engine/project';
import { diskOf } from '../engine/repo';
import type { Pack, Project, Repo } from '../engine/types';
import { ALWAYS, PACKS } from '../packs/all';
import { tellAgents, tellClaude } from './agents';
import { addToConfig } from './configFile';
import { addHooks, refreshHooks } from './hooks';
import { addScripts, install, installerOf, run, startPackage } from './install';
import { linkSkills } from './skills';

/** Makes the folder a git repo of its own, as the hooks and the checks need. */
const inGit = (root: string) => {
  const top = spawnSync('git', ['rev-parse', '--show-toplevel'], { cwd: root, encoding: 'utf8' });
  if (top.status !== 0) {
    run(['git', 'init', '-q'], root);
  } else if (top.stdout.trim() !== realpathSync(root)) {
    throw new Error(`${root} is inside another git repo: run this at its top`);
  }
};

/** Copies a folder of `.txt` files into a new project, without that ending, unless it has one by that name. */
const copyMissing = (from: string, root: string) => {
  if (!existsSync(from)) {
    return;
  }
  for (const file of readdirSync(from, { recursive: true, encoding: 'utf8' }).filter((one) => one.endsWith('.txt'))) {
    const target = join(root, file.replace(/\.txt$/, ''));
    if (existsSync(target)) {
      continue;
    }
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, readFileSync(join(from, file)));
  }
};

/** What only a new project gets: files to begin with, and the settings and packages of its tools. */
const begin = ({ packs, tools, repo: { root } }: Project) => {
  for (const { directory } of packs) {
    if (directory !== undefined) {
      copyMissing(join(directory, 'files'), root);
    }
  }
  startPackage(root);
  for (const tool of tools) {
    tool.begin?.(root);
  }
};

/** Brings everything Tenets has in a project up to this version: guides, skills, hooks, and the settings its tools run by. Answers with the files where someone changed its part, which stay as they are. */
export const link = (project: Project): string[] => {
  const { root } = project.repo;
  writeGuides(project);
  linkSkills(root, project.packs);
  for (const tool of project.tools) {
    tool.configure?.(project);
  }
  return [...tellAgents(project), ...refreshHooks(root)];
};

/** The name a pack is imported by: `react-web`, or `reactWeb`. */
const importName = (name: string): string => name.replaceAll(/-(?<letter>\w)/g, (_, letter: string) => letter.toUpperCase());

/** The packs of these names. */
export const packsNamed = (names: string[]): Pack[] =>
  names.map((name) => {
    const make = PACKS[importName(name)];
    if (!make) {
      throw new Error(
        `Tenets has no pack "${name}". It has ${Object.values(PACKS)
          .map((one) => one().name)
          .join(', ')}.`,
      );
    }
    return make();
  });

/** The packs for tools the project uses that aren't among these. */
export const unlisted = (read: Repo['read'], packs: Pack[]): Pack[] =>
  Object.values(PACKS)
    .map((make) => make())
    .filter((pack) => !packs.some(({ name }) => name === pack.name) && isUsed(read, pack));

/** The project with these packs, before its tenets.config.ts can be read: that needs Tenets installed. */
const plannedProject = (root: string, packs: Pack[]) => projectOf(diskOf(root), { packs }, ALWAYS);

/** A new project needs an empty folder, and one that is there already a package.json. */
const refuseUnfit = (root: string, asked: string[], fresh: boolean) => {
  if (fresh && readdirSync(root).some((file) => file !== '.git')) {
    throw new Error(`${root} has files in it already: go there and run \`tenets add ${asked.join(' ')}\``);
  }
  if (!fresh && !existsSync(join(root, 'package.json'))) {
    throw new Error(`${root} has no package.json: make one first, as \`bun init\` does`);
  }
};

/**
 * Gives the project in `root` what these packs bring. In one that is there already, no file or setting of its own changes, but
 * for its package.json, which names Tenets, and AGENTS.md and CLAUDE.md, which get a part. Answers with the hooks it has of its own.
 */
export const plant = async (root: string, asked: string[], fresh: boolean): Promise<string[]> => {
  const named = packsNamed(asked);
  mkdirSync(root, { recursive: true });
  refuseUnfit(root, asked, fresh);
  installerOf(root);
  inGit(root);
  const found = fresh ? [] : unlisted(diskOf(root).read, withNeeds(named));
  if (found.length > 0) {
    console.log(`This project uses ${found.map(({ name }) => name).join(' and ')} too, so those come along`);
  }
  const packs = [...named, ...found];
  addToConfig(
    root,
    packs.map(({ name }) => importName(name)),
    fresh,
  );
  const planned = plannedProject(root, packs);
  if (fresh) {
    begin(planned);
  }
  const tools = fresh ? planned.tools : [];
  addScripts(root, tools);
  const kept = addHooks(root);
  install(root, tools);
  link(await loadProject(root, ALWAYS));
  tellClaude(root);
  return kept;
};
