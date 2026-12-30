/** A stone as it falls: where its middle is, how it moves and how far it is turned. */
export type Stone = { x: number; y: number; fast: { x: number; y: number }; turn: number; spin: number };

const GRAVITY = 2600;
const RADIUS = 72;
const BOUNCE = 0.28;

/** Pushes two stones apart when they are in each other, and passes on some of their speed. */
const apart = (one: Stone, two: Stone) => {
  const [across, down] = [two.x - one.x, two.y - one.y];
  const distance = Math.hypot(across, down) || 1;
  const overlap = RADIUS * 2 - distance;
  if (overlap <= 0) return;
  const [sideways, upright] = [across / distance, down / distance];
  one.x -= (sideways * overlap) / 2;
  one.y -= (upright * overlap) / 2;
  two.x += (sideways * overlap) / 2;
  two.y += (upright * overlap) / 2;
  const closing = (one.fast.x - two.fast.x) * sideways + (one.fast.y - two.fast.y) * upright;
  if (closing <= 0) return;
  one.fast = { x: one.fast.x - closing * sideways * 0.6, y: one.fast.y - closing * upright * 0.6 };
  two.fast = { x: two.fast.x + closing * sideways * 0.6, y: two.fast.y + closing * upright * 0.6 };
};

const land = (stone: Stone, { floor, width }: { floor: number; width: number }) => {
  if (stone.y > floor - RADIUS) {
    stone.y = floor - RADIUS;
    stone.fast = { x: stone.fast.x * 0.82, y: -Math.abs(stone.fast.y) * BOUNCE };
    stone.spin *= 0.7;
  }
  const inside = Math.min(width - RADIUS, Math.max(RADIUS, stone.x));
  if (inside !== stone.x) stone.fast = { x: -stone.fast.x * BOUNCE, y: stone.fast.y };
  stone.x = inside;
};

/** Moves the stones on by a moment, in seconds. */
export const fall = (stones: Stone[], seconds: number, room: { floor: number; width: number }) => {
  for (const stone of stones) {
    stone.fast.y += GRAVITY * seconds;
    stone.x += stone.fast.x * seconds;
    stone.y += stone.fast.y * seconds;
    stone.turn += stone.spin * seconds;
  }
  // A few times over, since moving one apart from another can push it into a third.
  for (const _round of [1, 2, 3, 4]) {
    for (const [index, one] of stones.entries()) for (const two of stones.slice(index + 1)) apart(one, two);
    for (const stone of stones) land(stone, room);
  }
};
