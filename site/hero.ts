import { checksOf } from '../engine/check';
import type { Pack } from '../engine/types';
import { command, escaped } from './html';
import { glassAt } from './paint';
import { panesOf } from './rose';

type Fill = (text: string) => string;

/** Every tenet as a pane, those of a pack side by side in one color. */
const rose = (packs: Pack[], fill: Fill): string => {
  const all = packs.flatMap(({ name, tenets = [] }, index) => tenets.map((tenet) => ({ tenet, name, glass: glassAt(index) })));
  const panes = panesOf(all.length).map(({ path }, index) => {
    const one = all[index];
    if (!one) return '';
    const kept = checksOf(one.tenet).length > 0 ? 'checked' : 'taught';
    return `<path class="pane ${one.glass} ${kept} s${index % 4}" d="${path}" data-pane="${one.tenet.id}" data-pack-name="${one.name}" data-says="${escaped(fill(one.tenet.says).replaceAll('`', ''))}"/>`;
  });
  return `<svg id="rose" viewBox="-600 -600 1200 1200" aria-hidden="true"><circle r="592" class="wall"/><circle r="572" class="lead"/>${panes.join('')}<circle r="222" class="middle"/></svg>`;
};

export const hero = (packs: Pack[], count: number, fill: Fill): string => `<section class="hero">
<div class="pitch"><h1>What good code holds to</h1>
<p>From the people who wrote the books and the tools. Checked on every commit.</p>
${command('bunx github:aliofye/tenets new my-app')}</div>
<div class="window">${rose(packs, fill)}<a class="says" id="says" href="#packs"><b>${count} tenets</b><span>Touch the glass</span></a></div>
</section>`;
