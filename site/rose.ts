/** A piece of glass in the round window, and which way it points: 0 is up, and it goes round with the clock. */
export type Pane = { path: string; angle: number };

/** A ring of panes: where they start, where their sides end, and how far their tips reach beyond that. */
type Ring = { from: number; to: number; tip: number };

const RINGS: Ring[] = [
  { from: 232, to: 274, tip: 40 },
  { from: 322, to: 386, tip: 0 },
  { from: 394, to: 456, tip: 0 },
  { from: 464, to: 512, tip: 46 },
];
/** Half the width of the lead between two panes. */
const LEAD = 4;

const middleOf = ({ from, to, tip }: Ring): number => (from + to + tip) / 2;

/** How many panes each ring has, so that all of them are about as wide. */
export const sharesOf = (count: number): number[] => {
  const around = RINGS.reduce((sum, ring) => sum + middleOf(ring), 0);
  const inner = RINGS.slice(0, -1).map((ring) => Math.round((count * middleOf(ring)) / around));
  return [...inner, count - inner.reduce((sum, share) => sum + share, 0)];
};

const at = (radius: number, degrees: number): string => {
  const turn = (degrees * Math.PI) / 180;
  return `${(radius * Math.sin(turn)).toFixed(1)} ${(-radius * Math.cos(turn)).toFixed(1)}`;
};

const paneOf = ({ from, to, tip }: Ring, angle: number, width: number): Pane => {
  // The lead is as wide at the bottom of a pane as at its top.
  const side = (radius: number, way: number) => angle + way * (width / 2 - (LEAD * 180) / (Math.PI * radius));
  const top =
    tip > 0
      ? `Q${at(to + tip * 0.8, side(to, -1))} ${at(to + tip, angle)}Q${at(to + tip * 0.8, side(to, 1))} ${at(to, side(to, 1))}`
      : `A${to} ${to} 0 0 1 ${at(to, side(to, 1))}`;
  return {
    angle,
    path: `M${at(from, side(from, -1))}L${at(to, side(to, -1))}${top}L${at(from, side(from, 1))}A${from} ${from} 0 0 0 ${at(from, side(from, -1))}Z`,
  };
};

/** The panes of a window for this many tenets, going round with the clock, so what belongs together sits together. */
export const panesOf = (count: number): Pane[] =>
  sharesOf(count)
    .flatMap((share, index) => {
      const ring = RINGS[index];
      return ring ? Array.from({ length: share }, (_empty, place) => paneOf(ring, ((place + 0.5) * 360) / share, 360 / share)) : [];
    })
    .toSorted((one, two) => one.angle - two.angle);
