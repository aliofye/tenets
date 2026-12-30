import type { Pack } from '../engine/types';
import { stonesOf } from './arch';
import { command, escaped } from './html';
import { shadeAt } from './paint';

const CENTER = { x: 590, y: 640 };
const RING = { outer: 560, inner: 368 };
const FLOOR = 800;
/** How deep a stone is, up and to the right, in as many slices as make it look solid. */
const DEPTH = { x: 40, y: -26, slices: 14 };

const depth = Array.from({ length: DEPTH.slices }, (_empty, index) => 1 - index / DEPTH.slices);

/** A shape as a solid block: its slices from the back, then its face. */
const solid = (path: string, paint: string): string =>
  `${depth.map((part) => `<path class="side ${paint}" d="${path}" transform="translate(${(DEPTH.x * part).toFixed(1)} ${(DEPTH.y * part).toFixed(1)})"/>`).join('')}<path class="face ${paint}" d="${path}"/>`;

/** As many letters as fit along a stone at full size: a longer name is set smaller. */
const LETTERS = 10.5;

/** Turned to read along the stone, and never upside down. */
const label = (name: string, angle: number, { x, y }: { x: number; y: number }): string =>
  `<text x="${x}" y="${y}" transform="rotate(${angle > 90 ? 180 - angle : -angle} ${x} ${y})"><tspan font-size="${Math.min(1, LETTERS / name.length).toFixed(2)}em">${escaped(name)}</tspan></text>`;

const pier = (left: number): string => `<g>${solid(`M${left} ${CENTER.y + 4}h${RING.outer - RING.inner}V${FLOOR}h${RING.inner - RING.outer}Z`, 'clay')}</g>`;

/** The dawn behind the gate. */
const dawn = `<defs><linearGradient id="dawn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1e3a70"/><stop offset="0.45" stop-color="#7d8fae"/><stop offset="0.75" stop-color="#f2cf7c"/><stop offset="1" stop-color="#f7e3ae"/></linearGradient></defs><path fill="url(#dawn)" d="M${CENTER.x - RING.inner - 6} ${FLOOR}V${CENTER.y}A${RING.inner + 6} ${RING.inner + 6} 0 0 1 ${CENTER.x + RING.inner + 6} ${CENTER.y}V${FLOOR}Z"/>`;

/** Whether the stone beneath is drawn before it, and not the one to its left: what is behind comes first, and low on the right the depth goes up over the stone above. */
const isLowRight = ({ angle }: { angle: number }, stones: number): boolean => angle - 90 / stones < 33;

/** One stone for each pack, the first of them the keystone. */
const arch = ([keystone, ...packs]: Pack[]): string => {
  const half = Math.floor(packs.length / 2);
  const names = [...packs.slice(0, half), ...(keystone ? [keystone] : []), ...packs.slice(half)].map(({ name }) => name);
  const stones = stonesOf({ stones: names.length, ...RING, center: CENTER, keystone: 30, gap: 3 }).map(({ path, angle, middle }, index) => {
    const name = names[index] ?? '';
    const face = `${solid(path, name === keystone?.name ? 'gold' : shadeAt(index))}${label(name, angle, middle)}`;
    return {
      angle,
      text: `<g class="stone" data-stone="${name}" data-x="${middle.x}" data-y="${middle.y}" role="button" tabindex="0" aria-label="Pull out ${name}">${face}</g>`,
    };
  });
  const inOrder = [...stones.filter((stone) => !isLowRight(stone, names.length)), ...stones.filter((stone) => isLowRight(stone, names.length)).toReversed()];
  return `<svg id="arch" viewBox="0 20 1200 ${FLOOR + 10}" data-floor="${FLOOR}" role="group" aria-label="A gate with a stone for each pack">${dawn}${pier(CENTER.x - RING.outer)}${pier(CENTER.x + RING.inner)}${inOrder.map(({ text }) => text).join('')}</svg>`;
};

export const hero = (packs: Pack[], tenetCount: number): string => `<section class="hero">
<div class="pitch"><h1>Tenets</h1>
<p class="lead">What recognised experts, and the authors of your tools, say good code is. Each tenet names its source, or says it is an opinion. <b>Taught</b> to your agent before it writes. <b>Checked</b> on every commit after. And <b>yours</b> to change.</p>
${command('bunx github:aliofye/tenets new my-app react-web hono')}
<p class="small">${tenetCount} tenets in ${packs.length} packs, for TypeScript. Needs <a href="https://bun.sh">Bun</a>.</p></div>
<div class="arch">${arch(packs)}<p class="said" id="arch-said" aria-live="polite"><span>Each stone is a pack.</span><br><b>Pull one out.</b></p>
<button class="go" id="arch-build" type="button" hidden>Build it again</button></div>
</section>`;
