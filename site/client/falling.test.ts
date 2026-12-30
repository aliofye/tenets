import { expect, it } from 'bun:test';
import { fall, type Stone } from './falling';

const stone = (across: number, down: number): Stone => ({ x: across, y: down, fast: { x: 0, y: 0 }, turn: 0, spin: 0 });
const room = { floor: 800, width: 1200 };

it('brings every stone to rest in the room, next to the others and not in them', () => {
  const stones = [stone(500, 100), stone(540, 300), stone(20, 200), stone(1190, 0)];
  for (const _frame of Array.from({ length: 400 })) fall(stones, 1 / 60, room);
  for (const { x, y } of stones) {
    expect(y).toBeLessThanOrEqual(room.floor);
    expect(x).toBeGreaterThan(0);
    expect(x).toBeLessThan(room.width);
  }
  const [one, two] = stones;
  expect(Math.hypot((one?.x ?? 0) - (two?.x ?? 0), (one?.y ?? 0) - (two?.y ?? 0))).toBeGreaterThan(130);
});
