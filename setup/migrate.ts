import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { readBaseline, writeBaseline } from '../engine/baseline';
import { runtime } from '../engine/runtime';
import { tellClaude } from './agents';
import { withPacks } from './configFile';
import { changePackage, PREPARE, readPackage, version } from './install';
import { changed, dropIgnores, dropOption, dropPack, dropRules, renameRules } from './migrateConfig';
import { MIGRATIONS, OLD_PREPARES } from './migrations';
import { withEntry, withoutEntry } from './packageFile';

const CONFIG = 'tenets.config.ts';
/** Says which update was done here, so what the project then takes back out stays out. */
const DONE = 'node_modules/.tenets/migrated';

const inLastCommit = (root: string, file: string): string => spawnSync('git', ['show', `HEAD:./${file}`], { cwd: root, encoding: 'utf8' }).stdout;

const readFile = (root: string, file: string): string => (existsSync(join(root, file)) ? readFileSync(join(root, file), 'utf8') : '');

/** The names that are gone, in any version: nothing can be read that still has them, so it does not matter where a project comes from. */
const withoutGone = (text: string): string =>
  changed(
    text,
    MIGRATIONS.flatMap(({ packs = [], tenets = [], unchecked = [], options = [], renamed = {} }) => [
      ...packs.map(dropPack),
      dropRules(tenets),
      dropIgnores(unchecked),
      ...options.map(dropOption),
      renameRules(renamed),
    ]),
  );

/** Renames what is let past in the baseline. */
const renameBaseline = (root: string, names: Record<string, string>): string[] => {
  const baseline = readBaseline(root);
  const isOld = (id: string) => names[id] !== undefined && baseline?.[names[id]] === undefined;
  if (!baseline || !Object.keys(baseline).some(isOld)) {
    return [];
  }
  writeBaseline(root, Object.fromEntries(Object.entries(baseline).map(([id, files]) => [isOld(id) ? (names[id] ?? id) : id, files])));
  return ['tenets.baseline.json'];
};

/** Takes out the scripts that only call a command that is gone, and has an install go on when Tenets is not there. */
const updateScripts = (root: string): string[] => {
  const commands = new Set(MIGRATIONS.flatMap(({ commands: gone = [] }) => gone));
  const gone = Object.entries(readPackage(root).scripts ?? {}).filter(([, command]) => commands.has(command.replace(/^(?:bunx|npx) /, '').trim()));
  const isOld = OLD_PREPARES.includes(readPackage(root).scripts?.prepare ?? '');
  const change = (text: string) => {
    const kept = gone.reduce((found, [name]) => withoutEntry(found, 'scripts', name), text);
    return isOld ? withEntry(kept, 'scripts', ['prepare', PREPARE]) : kept;
  };
  if (!changePackage(root, change)) {
    return [];
  }
  return ['package.json'];
};

/** The versions between the one the last commit uses and this one, unless that update was done here already and the config is being worked on since. */
const passed = (root: string): typeof MIGRATIONS => {
  const from = /"@aliofye\/tenets"\s*:\s*"[^"<>|]*?(?<version>\d+\.\d+\.\d+)"/.exec(inLastCommit(root, 'package.json'))?.groups?.version;
  const own = version().replace(/^v/, '');
  if (from === undefined) {
    return [];
  }
  const update = `${from} ${own}`;
  const isDone = readFile(root, DONE) === update && readFile(root, CONFIG) !== inLastCommit(root, CONFIG);
  if (isDone) {
    return [];
  }
  const since = MIGRATIONS.filter((one) => runtime.semver.order(one.version, from) > 0);
  if (since.length === 0) {
    return [];
  }
  mkdirSync(dirname(join(root, DONE)), { recursive: true });
  writeFileSync(join(root, DONE), update);
  return since;
};

/** The config with the packs that hold what it held to before. */
const withAdded = (text: string, packs: string[]): string => {
  const now = withPacks(text, packs);
  if (now === undefined) {
    console.log(`Add \`${packs.map((name) => `${name}()`).join('`, `')}\` to \`packs\` yourself: they hold what every project held to before`);
  }
  return now ?? text;
};

/** Once, and not where the project has no such file: it may have taken that out. */
const pointed = (root: string, since: typeof MIGRATIONS): string[] =>
  since.some(({ tellsClaude = false }) => tellsClaude) && existsSync(join(root, 'CLAUDE.md')) ? tellClaude(root) : [];

/** Brings what a project says to Tenets up to this version. Answers with the files it changed. */
export const migrate = (root: string): string[] => {
  const text = readFile(root, CONFIG);
  if (text === '') {
    return [];
  }
  const since = passed(root);
  const moved = Object.fromEntries(since.flatMap((one) => Object.entries(one.moved ?? {})));
  const renamed = Object.fromEntries(MIGRATIONS.flatMap((one) => Object.entries(one.renamed ?? {})));
  const added = since.flatMap((one) => one.added ?? []);
  const held = changed(withoutGone(text), [renameRules(moved)]);
  const now = added.length > 0 ? withAdded(held, added) : held;
  if (now !== text) {
    writeFileSync(join(root, CONFIG), now);
  }
  return [...(now === text ? [] : [CONFIG]), ...renameBaseline(root, { ...renamed, ...moved }), ...updateScripts(root), ...pointed(root, since)];
};
