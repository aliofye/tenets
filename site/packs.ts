import { checksOf } from '../engine/check';
import { isOpinion, sourcesOf } from '../engine/guide';
import type { Pack, Tenet } from '../engine/types';
import { ALWAYS } from '../packs/all';
import { code, command, escaped, sentence } from './html';
import { paintAt } from './paint';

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
  const more = [
    how && `<p><b>How</b> ${sentence(fill(how))}.</p>`,
    sign && `<p><b>You broke it when</b> ${sentence(fill(sign))}.</p>`,
    exampleOf(tenet, fill),
  ].filter(Boolean);
  return `<li id="${id}" data-tenet class="${isChecked ? 'checked' : 'taught'}">
  <h4>${sentence(fill(says))}</h4>
  ${sourceLine(tenet, pack)}
  <p>${sentence(fill(why))}.</p>
  ${more.length > 0 ? `<details><summary>${tenet.example ? 'How, with an example' : 'How to keep it'}</summary>${more.join('')}</details>` : ''}
</li>`;
};

const packSection = (pack: Pack, paint: string, fill: Fill): string => {
  const { name, about, tenets = [], needs = [] } = pack;
  const isAlways = ALWAYS.some((one) => one.name === name);
  const checked = tenets.filter((tenet) => checksOf(tenet).length > 0).length;
  const counts = tenets.length > 0 ? `<p class="counts"><b>${tenets.length}</b> tenets, ${checked === tenets.length ? 'all' : checked} checked</p>` : '';
  const builtOn = needs.length > 0 ? `<p>Builds on ${needs.map((need) => `<a href="#${need.name}">${need.name}</a>`).join(' and ')}</p>` : '';
  return `<section class="pack ${paint}" id="${name}" data-pack aria-labelledby="${name}-title">
<header><h3 id="${name}-title">${name}</h3><p>${sentence(about.replace(' (always included)', ''))}.</p>${counts}${builtOn}
${isAlways ? '<p>In every project</p>' : command(`bunx tenets add ${name}`)}</header>
<ul>${tenets.map((tenet) => tenetRow(tenet, pack, fill)).join('\n')}</ul>
</section>`;
};

/** Every pack with its tenets, in the order given. */
export const packSections = (packs: Pack[], fill: Fill): string => packs.map((pack, index) => packSection(pack, paintAt(index), fill)).join('\n');
