import { checksOf } from '../engine/check';
import { isOpinion, sourcesOf } from '../engine/guide';
import type { Pack, Tenet } from '../engine/types';
import { ALWAYS } from '../packs/all';
import { code, command, escaped, sentence } from './html';
import { glassAt } from './paint';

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
  if (links.length > 0) return `<p class="source">Source: ${links.join(', ')}</p>`;
  return isOpinion(tenet, [pack]) ? '<p class="source"><b>An opinion</b>, with no source</p>' : '';
};

const tenetRow = (tenet: Tenet, pack: Pack, fill: Fill): string => {
  const { id, says, why, how, sign } = tenet;
  const isChecked = checksOf(tenet).length > 0;
  return `<li id="${id}" data-tenet class="${isChecked ? 'checked' : 'taught'}"><details><summary>${sentence(fill(says))}</summary>
<p>${sentence(fill(why))}.</p>
${how ? `<p><b>How</b> ${sentence(fill(how))}.</p>` : ''}${sign ? `<p><b>You broke it when</b> ${sentence(fill(sign))}.</p>` : ''}${exampleOf(tenet, fill)}
${sourceLine(tenet, pack)}</details></li>`;
};

const COLUMNS = 3;

/** A small window with a pane for each of the pack's tenets. */
const lancet = ({ tenets = [] }: Pack, glass: string): string => {
  const rows = Math.ceil(tenets.length / COLUMNS);
  const panes = tenets.map((tenet, index) => {
    const row = Math.floor(index / COLUMNS);
    const across = 200 / (row === rows - 1 ? tenets.length - row * COLUMNS : COLUMNS);
    const kept = checksOf(tenet).length > 0 ? 'checked' : 'taught';
    return `<rect class="pane ${glass} ${kept} s${(index * 3 + row) % 4}" x="${((index % COLUMNS) * across).toFixed(1)}" y="${((row * 300) / rows).toFixed(1)}" width="${across.toFixed(1)}" height="${(300 / rows).toFixed(1)}"/>`;
  });
  return `<svg viewBox="-8 -8 216 316" aria-hidden="true"><g clip-path="url(#lancet)">${panes.join('')}</g><path class="frame" d="M0 300V130C0 60 50 16 100 0C150 16 200 60 200 130V300Z"/></svg>`;
};

/** The packs as a row of windows, to choose one from. */
export const windows = (packs: Pack[]): string =>
  `<div class="windows" role="group" aria-label="Packs">${packs.map((pack, index) => `<button type="button" data-window="${pack.name}" aria-pressed="${index === 0}">${lancet(pack, glassAt(index))}<b>${pack.name}</b></button>`).join('')}</div>`;

const packSection = (pack: Pack, index: number, fill: Fill): string => {
  const { name, about, tenets = [] } = pack;
  const isAlways = ALWAYS.some((one) => one.name === name);
  return `<section class="pack ${glassAt(index)}" id="${name}" data-pack aria-labelledby="${name}-title"${index === 0 ? '' : ' hidden'}>
<header><h3 id="${name}-title">${name}</h3><p>${sentence(about.replace(' (always included)', ''))}.</p>
${isAlways ? '<p><b>In every project</b></p>' : command(`bunx tenets add ${name}`)}</header>
<ul>${tenets.map((tenet) => tenetRow(tenet, pack, fill)).join('\n')}</ul>
</section>`;
};

/** Every pack with its tenets, in the order given; one shows at a time. */
export const packSections = (packs: Pack[], fill: Fill): string => packs.map((pack, index) => packSection(pack, index, fill)).join('\n');
