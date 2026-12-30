/** An arch of stones, seen from its front and a little from the left. */
export type Arch = {
  stones: number;
  outer: number;
  inner: number;
  center: { x: number; y: number };
  /** How far the stone in the middle stands out. */ keystone: number;
  gap: number;
};

type Stone = {
  path: string;
  /** Which way it points from the center, in degrees: 180 is left, 90 is up. */ angle: number;
  middle: { x: number; y: number };
  isKeystone: boolean;
};

const rounded = (value: number): number => Math.round(value * 10) / 10;

const pointAt = ({ x, y }: Arch['center'], radius: number, degrees: number) => {
  const turn = (degrees * Math.PI) / 180;
  return { x: rounded(x + radius * Math.cos(turn)), y: rounded(y - radius * Math.sin(turn)) };
};

/** The stones from left to right, each cut toward the center, as a mason does. */
export const stonesOf = ({ stones, outer, inner, center, keystone, gap }: Arch): Stone[] => {
  const width = 180 / stones;
  return Array.from({ length: stones }, (_empty, index) => {
    const angle = 180 - width * (index + 0.5);
    const isKeystone = index === (stones - 1) / 2;
    const top = isKeystone ? outer + keystone : outer;
    const bottom = isKeystone ? inner - keystone / 2 : inner;
    const [from, to] = [angle + width / 2, angle - width / 2];
    // The gap is as wide at the bottom of a stone as at its top.
    const corner = (radius: number, side: number, inward: number) => pointAt(center, radius, side + (inward * gap * 90) / (Math.PI * radius));
    const [one, two, three, four] = [corner(top, from, -1), corner(top, to, 1), corner(bottom, to, 1), corner(bottom, from, -1)];
    const path = `M${one.x} ${one.y}A${top} ${top} 0 0 1 ${two.x} ${two.y}L${three.x} ${three.y}A${bottom} ${bottom} 0 0 0 ${four.x} ${four.y}Z`;
    return { path, angle, middle: pointAt(center, (outer + inner) / 2, angle), isKeystone };
  });
};
