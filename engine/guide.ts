import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { checksOf, sureChecksOf } from './check';
import type { Pack, Project, Source, Tenet } from './types';

/** What Tenets makes for a project, from its config. It is made anew by each command, so it is never committed. */
export const MADE = 'node_modules/.tenets';

/** Writes a file Tenets makes for the project, when it isn't there as it should be. */
export const writeMade = (root: string, name: string, text: string) => {
  const file = join(root, MADE, name);
  if (existsSync(file) && readFileSync(file, 'utf8') === text) {
    return;
  }
  mkdirSync(join(file, '..'), { recursive: true });
  writeFileSync(file, text);
};

export const sourcesOf = ({ source = [] }: Tenet): Source[] => [source].flat();

/** Whether a tenet is an opinion, by itself or with the rest of its pack. */
export const isOpinion = (tenet: Tenet, packs: Pack[]): boolean =>
  tenet.opinionated === true || packs.some(({ opinionated, tenets }) => opinionated === true && tenets?.includes(tenet) === true);

/** Whether someone has to read for it: no check sees it, or one sees only a part of it. */
export const needsReview = (tenet: Tenet): boolean => checksOf(tenet).length === 0 || tenet.review !== undefined;

/** How much of a tenet its checks hold: what they cannot be sure of is for a reviewer. */
export const heldBy = (tenet: Tenet, config?: Project['config']): 'nothing' | 'part' | 'all' => {
  const sure = sureChecksOf(tenet, config).length;
  if (sure === 0) {
    return 'nothing';
  }
  return needsReview(tenet) || sure < checksOf(tenet).length ? 'part' : 'all';
};

const MARKS = { nothing: '', part: ' ✓ (in part)', all: ' ✓' };

/** A tenet in the words a person or an agent reads before writing code. */
export const taught = (tenet: Tenet, config?: Project['config']): string => {
  const { says, why, how, sign } = tenet;
  const sources = sourcesOf(tenet).map(({ name }) => name);
  return [
    `- **${says}.**${MARKS[heldBy(tenet, config)]} ${why}.`,
    how !== undefined && `${how}.`,
    sign !== undefined && `*You broke it when ${sign}.*`,
    sources.length > 0 && `(${sources.join('; ')})`,
  ]
    .filter(Boolean)
    .join(' ');
};

export const textIn = ({ directory }: Pack, name: string): string => {
  const file = directory === undefined ? '' : join(directory, name);
  return existsSync(file) ? readFileSync(file, 'utf8').trim() : '';
};

/** A pack's guide: what it says for itself and, in a file by its name, beside another pack of the project; then its tenets, all with the project's own paths. */
const packGuide = ({ tenets, packs, fill, config }: Project, pack: Pack): string => {
  const own = tenets.filter((tenet) => pack.tenets?.includes(tenet) === true).map((tenet) => taught(tenet, config));
  const beside = packs.map(({ name }) => textIn(pack, `${name}.md`));
  const intro = textIn(pack, 'guide.md') || (own.length > 0 ? `# ${pack.about}` : '');
  return fill([intro, ...beside, own.join('\n')].filter(Boolean).join('\n\n'));
};

const ownGuide = ({ config, fill }: Project): string =>
  config.tenets !== undefined && config.tenets.length > 0
    ? fill(`# What this project holds to itself\n\n${config.tenets.map((tenet) => taught(tenet, config)).join('\n')}`)
    : '';

/** Every guide of a project, by the name of its pack, and `project` for the project's own. */
export const guidesOf = (project: Project): { name: string; text: string }[] =>
  [...project.packs.map((pack) => ({ name: pack.name, text: packGuide(project, pack) })), { name: 'project', text: ownGuide(project) }].filter(
    ({ text }) => text,
  );

/** Writes the guides where the project's agents find them. */
export const writeGuides = (project: Project) => {
  const folder = join(project.repo.root, MADE, 'guide');
  const guides = guidesOf(project);
  const isOld = (file: string) => !guides.some(({ name }) => file === `${name}.md`);
  if (existsSync(folder)) {
    for (const file of readdirSync(folder).filter(isOld)) {
      rmSync(join(folder, file));
    }
  }
  for (const { name, text } of guides) {
    writeMade(project.repo.root, `guide/${name}.md`, `${text}\n`);
  }
};

/** One tenet with all there is to know of it. */
export const explained = ({ tenets, waiting, off, fill, config, packs }: Project, id: string): string => {
  const needed = waiting.find((one) => one.id === id)?.withPack;
  if (needed !== undefined) {
    throw new Error(`${id} holds only with the pack \`${needed}\`, which this project does not have`);
  }
  const tenet = [...tenets, ...off.map((one) => one.tenet)].find((one) => one.id === id);
  if (!tenet) {
    throw new Error(`There is no tenet ${id}. \`tenets list\` shows them all`);
  }
  const { says, why, how, sign, example = {} } = tenet;
  const rule: { severity?: string; reason?: string; ignores?: Record<string, string> } | undefined = config.rules?.[id];
  const files = Object.entries(example).map(([file, text]) => `${fill(file)}\n\n${text.trimEnd().replaceAll(/^/gm, '    ')}`);
  const parts = [
    `${id}: ${says}`,
    `Why: ${why}`,
    how !== undefined && `How: ${how}`,
    sign !== undefined && `You broke it when ${sign}`,
    ...sourcesOf(tenet).map(({ name, url }) => `Source: ${name}, ${url}`),
    isOpinion(tenet, packs) && 'Source: none, this one is an opinion',
    rule?.reason !== undefined && `${rule.severity === 'off' ? 'Off' : 'Left to the review'} here: ${rule.reason}`,
    rule?.ignores &&
      `Ignores: ${Object.entries(rule.ignores)
        .map(([pattern, because]) => `${pattern} (${because})`)
        .join(', ')}`,
  ].filter((part) => typeof part === 'string');
  return [fill(parts.join('\n')), ...files].join('\n\n');
};

const SIGNS = { nothing: '·', part: '◐', all: '✓' };

/** Every tenet in a line, with whether it is checked, only taught, or off. */
export const listed = ({ tenets, off, fill, packs, config }: Project): string => {
  const width = Math.max(...[...tenets, ...off.map(({ tenet }) => tenet)].map(({ id }) => id.length));
  const lineOf = (tenet: Tenet, mark: string) => `${mark}${isOpinion(tenet, packs) ? '~' : ' '} ${tenet.id.padEnd(width)}  ${fill(tenet.says)}`;
  return [
    ...tenets.map((tenet) => lineOf(tenet, SIGNS[heldBy(tenet, config)])),
    ...off.map(({ tenet, reason }) => `${lineOf(tenet, '-')} (off: ${reason})`),
    '',
    '✓ checked   ◐ checked in part   · read for in review   - off   ~ an opinion, with no source',
  ].join('\n');
};
