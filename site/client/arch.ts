import { find, findAll, isStill } from './dom';
import { fall, type Stone } from './falling';

type Piece = { shape: SVGGElement; slices: SVGElement[]; name: string; home: { x: number; y: number }; now: Stone };

const piecesOf = (): Piece[] =>
  findAll<SVGGElement>('[data-stone]').map((shape) => {
    const home = { x: Number(shape.dataset.x), y: Number(shape.dataset.y) };
    const slices = [...shape.children].filter((child) => child instanceof SVGElement);
    for (const slice of slices) slice.dataset.place = slice.getAttribute('transform') ?? '';
    return { shape, slices, name: shape.dataset.stone ?? '', home, now: { ...home, fast: { x: 0, y: 0 }, turn: 0, spin: 0 } };
  });

/** Each slice turns by itself, so the light and the depth stay where they are while the stone tumbles. */
const draw = ({ slices, home, now }: Piece) => {
  const move = `translate(${(now.x - home.x).toFixed(1)} ${(now.y - home.y).toFixed(1)})`;
  const turn = `rotate(${now.turn.toFixed(1)} ${home.x} ${home.y})`;
  for (const slice of slices) {
    const place = slice.dataset.place ?? '';
    slice.setAttribute('transform', slice instanceof SVGTextElement ? `${move} ${turn} ${place}` : `${move} ${place} ${turn}`);
  }
};

/** Calls `step` for each frame until it answers that it is done, and never two of them at once. */
const animation = () => {
  const run = { id: 0 };
  return (step: (seconds: number, passed: number) => boolean) => {
    cancelAnimationFrame(run.id);
    const start = performance.now();
    const next = (before: number) => (now: number) => {
      if (step(Math.min((now - before) / 1000, 1 / 30), (now - start) / 1000)) run.id = requestAnimationFrame(next(now));
    };
    run.id = requestAnimationFrame(next(start));
  };
};

const collapse = (pieces: Piece[], pulled: Piece, animate: ReturnType<typeof animation>) => {
  const floor = Number(find<SVGElement>('#arch').dataset.floor);
  for (const { home, now } of pieces) {
    const away = home.x - pulled.home.x;
    now.fast = { x: away * 0.25 + (Math.random() - 0.5) * 220, y: -Math.random() * 160 };
    now.spin = (Math.random() - 0.5) * 220 + away * 0.12;
  }
  pulled.now.fast = { x: (pulled.home.x - 590) * 1.6, y: -900 };
  const stones = pieces.map(({ now }) => now);
  const step = (seconds: number, passed: number) => {
    // Too few frames would let a stone fall through another.
    for (const _half of [1, 2]) fall(stones, seconds / 2, { floor, width: 1200 });
    if (passed > 2.4) for (const stone of stones) stone.spin = 0;
    for (const piece of pieces) draw(piece);
    return passed < 4;
  };
  if (!isStill()) return animate(step);
  for (const passed of Array.from({ length: 240 }, (_empty, frame) => frame / 60)) step(1 / 60, passed);
};

const rebuild = (pieces: Piece[], animate: ReturnType<typeof animation>) => {
  const from = pieces.map(({ now }) => ({ ...now }));
  const byHeight = pieces.toSorted((one, two) => two.home.y - one.home.y);
  const step = (_seconds: number, passed: number) => {
    for (const [index, piece] of pieces.entries()) {
      // From the ground up, as an arch is built.
      const part = isStill() ? 1 : Math.min(1, Math.max(0, (passed - byHeight.indexOf(piece) * 0.05) / 0.45));
      const eased = 1 - (1 - part) ** 3;
      const start = from[index] ?? piece.now;
      const near = (one: number, two: number) => one + (two - one) * eased;
      piece.now = { x: near(start.x, piece.home.x), y: near(start.y, piece.home.y), turn: near(start.turn, 0), spin: 0, fast: { x: 0, y: 0 } };
      draw(piece);
    }
    return passed < 1.3;
  };
  animate(step);
};

/** An arch whose stones hold each other: take one out, and all of it comes down. */
export const startArch = () => {
  const pieces = piecesOf();
  const animate = animation();
  const said = find('#arch-said');
  const again = find('#arch-build');
  const start = said.innerHTML;
  const pull = (piece: Piece) => {
    if (!again.hidden) return;
    collapse(pieces, piece, animate);
    const name = document.createElement('b');
    name.textContent = piece.name;
    said.replaceChildren('You took out ', name, '. Each one holds the others.');
    again.hidden = false;
    find('.arch').classList.add('fallen');
  };
  for (const piece of pieces) {
    piece.shape.addEventListener('click', () => pull(piece));
    piece.shape.addEventListener('keydown', ({ key }) => {
      if (key === 'Enter' || key === ' ') pull(piece);
    });
  }
  again.addEventListener('click', () => {
    rebuild(pieces, animate);
    said.innerHTML = start;
    again.hidden = true;
    find('.arch').classList.remove('fallen');
  });
};
