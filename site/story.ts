const point = (turn = 0) => `${(100 + 300 * Math.sin(turn)).toFixed(0)} ${(150 - 300 * Math.cos(turn)).toFixed(0)}`;

/** Light from behind, in slices around the middle of the picture. */
const rays = (glass: string): string =>
  Array.from({ length: 12 }, (_empty, index) => {
    const [from, to] = [index, index + 1].map((step) => (step * Math.PI) / 6);
    return `<path class="${glass} s${index % 4}" d="M100 150L${point(from)}L${point(to)}Z"/>`;
  }).join('');

const BOOK = `<circle class="amber s1" cx="100" cy="112" r="46"/><path class="clear" d="M100 158C80 140 48 138 26 146V226C48 218 80 220 100 238Z"/><path class="clear" d="M100 158C120 140 152 138 174 146V226C152 218 120 220 100 238Z"/><path class="ruby" d="M20 236C48 226 80 230 100 248C120 230 152 226 180 236V252C152 242 120 246 100 264C80 246 48 242 20 252Z"/><path class="line" d="M42 164C58 162 74 166 86 174M42 184C58 182 74 186 86 194M158 164C142 162 126 166 114 174M158 184C142 182 126 186 114 194"/>`;
const SCALES = `<circle class="amber s1" cx="100" cy="84" r="16"/><path class="amber" d="M94 100H106V240H94Z"/><path class="amber s2" d="M64 240H136L148 262H52Z"/><path class="amber s1" d="M30 128L170 108V120L30 140Z"/><path class="line" d="M38 138L16 192M38 138L62 192M162 120L140 172M162 120L186 172"/><path class="ruby" d="M10 192H68C66 214 52 222 39 222S12 214 10 192Z"/><path class="emerald" d="M134 172H192C190 194 176 202 163 202S136 194 134 172Z"/>`;
const CHISEL = `<path class="clear" d="M34 270V176A66 66 0 0 1 166 176V270Z"/><path class="line" d="M62 176H112M62 200H138M62 224H98"/><path class="amber" d="M128 214L118 190L180 116L196 130Z"/><path class="clear" d="M118 190L128 214L104 226Z"/><path class="ruby" d="M132 58L158 36L206 92L180 114Z"/><path class="amber s2" d="M144 82L160 96L98 158L86 146Z"/>`;

const picture = (glass: string, drawn: string, says: string): string =>
  `<figure><svg viewBox="-8 -8 216 316" aria-hidden="true"><g clip-path="url(#lancet)">${rays(glass)}${drawn}</g><path class="frame" d="M0 300V130C0 60 50 16 100 0C150 16 200 60 200 130V300Z"/></svg><figcaption>${says}</figcaption></figure>`;

/** What Tenets does, for someone who only looks at the pictures. */
export const story = (): string => `<section class="band story" aria-label="How it works">
<svg width="0" height="0" aria-hidden="true"><defs><clipPath id="lancet"><path d="M0 300V130C0 60 50 16 100 0C150 16 200 60 200 130V300Z"/></clipPath></defs></svg>
${picture('cobalt', BOOK, 'Your agent reads them')}${picture('violet', SCALES, 'Every commit is weighed')}${picture('sky', CHISEL, 'You carve your own')}</section>`;
