import { checksOf } from '../engine/check';
import { isOpinion, needsReview, sourcesOf } from '../engine/guide';
import type { Pack, Tenet } from '../engine/types';
import { ALWAYS } from '../packs/all';
import { code, command, escaped, sentence } from './html';

type Fill = (text: string) => string;

const exampleOf = ({ example }: Tenet, fill: Fill): string => {
  if (!example) return '';
  const files = Object.entries(example)
    .filter(([, text]) => text.trim())
    .map(([file, text]) => `<figure><figcaption>${escaped(fill(file))}</figcaption>${code(fill(text))}</figure>`);
  return files.join('');
};

const sourceLine = (tenet: Tenet, pack: Pack): string => {
  const links = sourcesOf(tenet).map(({ name, url }) => `<a href="${escaped(url)}">${escaped(name)}</a>`);
  if (links.length > 0) return `<p class="source">As written by ${links.join(', ')}</p>`;
  return isOpinion(tenet, [pack]) ? '<p class="source">An opinion, with no source</p>' : '';
};

const tenetRow = (tenet: Tenet, place: number, pack: Pack, fill: Fill): string => {
  const { id, says, why, how, sign } = tenet;
  const mark = needsReview(tenet) ? 'checked in part' : 'checked';
  return `<li id="${id}" data-tenet><details><summary><sup>${place}</sup><span>${sentence(fill(says))}</span>${checksOf(tenet).length > 0 ? `<em>${mark}</em>` : ''}</summary><div class="more">
<p>${sentence(fill(why))}.</p>
${how ? `<p><b>How</b> ${sentence(fill(how))}.</p>` : ''}${sign ? `<p><b>Thou hast broken it when</b> ${sentence(fill(sign))}.</p>` : ''}${exampleOf(tenet, fill)}
${sourceLine(tenet, pack)}<p class="source"><a href="#${id}">Link to this tenet</a></p></div></details></li>`;
};

/** What a pack is called on the page, where its own name is not how people write it. */
const TITLES: Record<string, string> = {
  architecture: 'Architecture',
  'claude-agent': 'Claude agents',
  drizzle: 'Drizzle',
  electrobun: 'Electrobun',
  git: 'Git',
  hono: 'Hono',
  performance: 'Performance',
  react: 'React',
  'react-native': 'React Native',
  'react-web': 'React for the web',
  server: 'Server',
  shadcn: 'shadcn/ui',
  style: 'Style',
  'tanstack-query': 'TanStack Query',
  typescript: 'TypeScript',
  'ui-design': 'UI design',
  zod: 'Zod',
};
const titleOf = ({ name }: Pack): string => TITLES[name] ?? name;

/** The packs as a list of contents, to choose one from. */
export const contents = (packs: Pack[]): string =>
  `<div class="contents" role="group" aria-label="Packs">${packs.map((pack, index) => `<button type="button" data-choose="${pack.name}" aria-pressed="${index === 0}"><b>${titleOf(pack)}</b><i>${pack.tenets?.length ?? 0} tenets</i></button>`).join('')}</div>`;

const packSection = (pack: Pack, index: number, fill: Fill): string => {
  const { name, about, tenets = [] } = pack;
  const isAlways = ALWAYS.some((one) => one.name === name);
  return `<section class="pack" id="${name}" data-pack aria-labelledby="${name}-title"${index === 0 ? '' : ' hidden'}>
<header><h3 id="${name}-title">${titleOf(pack)}</h3><p>${sentence(about.replace(' (always included)', ''))}.</p>
${isAlways ? '<p class="always">In every project</p>' : command(`bunx tenets add ${name}`)}</header>
<ol>${tenets.map((tenet, place) => tenetRow(tenet, place + 1, pack, fill)).join('\n')}</ol>
</section>`;
};

/** Every pack with its tenets, in the order given; one shows at a time. */
export const packSections = (packs: Pack[], fill: Fill): string => packs.map((pack, index) => packSection(pack, index, fill)).join('\n');
