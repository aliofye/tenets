import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { tellAgents } from './agents';
import { addScripts, install, run, startPackage } from './install';
import { unlisted, withNeeds } from './project';
import { linkSkills } from './skills';
import type { Base } from './types';

/** Makes the folder a git repo of its own, as the hooks and the guards need. */
const inGit = (root: string) => {
  const top = spawnSync('git', ['rev-parse', '--show-toplevel'], { cwd: root, encoding: 'utf8' });
  if (top.status !== 0) run(['git', 'init', '-q'], root);
  else if (top.stdout.trim() !== realpathSync(root)) throw new Error(`${root} is inside another git repo: run this at its top`);
};

/** Copies a folder of `.txt` files in, without that ending, and answers with the ones the project has already, which stay as they are. */
export const copyMissing = (from: string, root: string, alsoCalled: Record<string, string[]> = {}): string[] => {
  if (!existsSync(from)) return [];
  const files = readdirSync(from, { recursive: true, encoding: 'utf8' }).filter((file) => file.endsWith('.txt'));
  return files.flatMap((file) => {
    const name = file.replace(/\.txt$/, '');
    const target = join(root, name);
    const there = [name, ...(alsoCalled[name] ?? [])].find((one) => existsSync(join(root, one)));
    if (there) return [there];
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, readFileSync(join(from, file)), { mode: name.startsWith('.githooks/') ? 0o755 : 0o644 });
    return [];
  });
};

/** The names in a tenets.config.ts's stack, in either kind of quotes. */
const LIST = /stack:\s*\[([^\]]*)\]/;
const listedIn = (config: string): string[] => [...(LIST.exec(config)?.[1] ?? '').matchAll(/['"]([^'"]+)['"]/g)].map(([, name = '']) => name);

/** Writes tenets.config.ts, or adds the parts to the stack in the one that is there; answers with the whole stack. */
const addToConfig = (root: string, asked: string[]): string[] => {
  const file = join(root, 'tenets.config.ts');
  const text = existsSync(file)
    ? readFileSync(file, 'utf8')
    : "import { defineTenets } from '@aliofye/tenets';\n\n/** What this project decided for itself: the editor shows what else can go here. */\nexport default defineTenets({\n  stack: [],\n});\n";
  const found = LIST.exec(text)?.[1];
  if (found === undefined) throw new Error('tenets.config.ts has no `stack` list to add to');
  const names = listedIn(text);
  const quote = found.includes('"') ? '"' : "'";
  const added = asked.filter((name) => !names.includes(name)).map((name) => `${quote}${name}${quote}`);
  const all = [found.trim().replace(/,$/, ''), ...added].filter(Boolean).join(', ');
  writeFileSync(
    file,
    text.replace(LIST, () => `stack: [${all}]`),
  );
  return [...new Set([...names, ...asked])];
};

/** Turns the hooks on, unless the project has its own somewhere else. */
const hooksOn = (root: string) => {
  const set = spawnSync('git', ['config', 'core.hooksPath'], { cwd: root, encoding: 'utf8' }).stdout.trim();
  if (set && set !== '.githooks') console.log(`The git hooks stay in ${set}, which this project had already: call \`tenets check\` from there`);
  else run(['git', 'config', 'core.hooksPath', '.githooks'], root);
};

/** Points the project's settings, its agents and their skills at the ones here. Answers with the settings files that changed. */
export const link = (root: string, stack: Base[]): string[] => {
  tellAgents(root, stack);
  linkSkills(root, stack);
  return stack.flatMap((base) => base.configure?.(root, stack) ?? []);
};

/**
 * Gives the project in `root` what these parts bring. Files that are there stay, but for settings, which are
 * linked to Tenets'. Answers with the files it left as they were.
 */
export const plant = (root: string, asked: string[], fresh: boolean): string[] => {
  withNeeds(asked);
  mkdirSync(root, { recursive: true });
  if (fresh && readdirSync(root).some((file) => file !== '.git'))
    throw new Error(`${root} has files in it already: go there and run \`tenets add ${asked.join(' ')}\``);
  inGit(root);
  const found = fresh ? [] : unlisted(root, withNeeds(asked));
  if (found.length > 0) console.log(`This project uses ${found.join(' and ')} too, so the files it writes are left alone`);
  const stack = withNeeds(addToConfig(root, [...asked, ...found]));
  const kept = stack.flatMap(({ folder, alsoCalled }) => copyMissing(join(folder, 'files'), root, alsoCalled));
  startPackage(root);
  addScripts(root, stack);
  const linked = link(root, stack);
  install(root, stack);
  hooksOn(root);
  if (linked.length > 0) console.log(`Now use Tenets' settings under their own: ${linked.join(', ')}`);
  return kept;
};
