import { choices, find, say } from './dom';

/** How long each step of a save takes, in hundredths of the track. */
const READ = 12;
const WAIT = 16;
const WRITE = 12;
const FIRST = 0;
const WHOLE = READ + WAIT + WRITE;
const IN_CART = 3;

export type Race = { starts: number; reads: number; writes: number; first: number };

/** What the second tab reads and writes when it saves at `asked`, and when it gets its turn. */
export const raceAt = (asked: number, isQueued: boolean): Race => {
  const starts = isQueued ? Math.max(asked, FIRST + WHOLE) : asked;
  const isLate = starts + READ > WHOLE;
  // The one that writes last read before the other wrote, unless the first was done.
  const reads = isLate ? IN_CART + 1 : IN_CART;
  return { starts, reads, writes: reads + 1, first: IN_CART + 1 };
};

const place = (lane: string, starts: number, reads: number) => {
  const row = find(`#${lane} .track`);
  row.style.setProperty('--starts', `${starts}%`);
  find(`#${lane} .read i`).textContent = String(reads);
  find(`#${lane} .write i`).textContent = String(reads + 1);
};

export const startRace = () => {
  const slider = find<HTMLInputElement>('#race-start');
  const state = { isQueued: false };
  const show = () => {
    const { starts, reads, writes } = raceAt(Number(slider.value), state.isQueued);
    place('one', FIRST, IN_CART);
    place('two', starts, reads);
    const isWhole = writes === IN_CART + 2;
    const safe = state.isQueued ? 'The second waits its turn, whenever it comes.' : 'This time. The first was done before the second looked.';
    say(find('#race-outcome'), {
      good: isWhole,
      loud: isWhole ? `${writes} in the cart` : 'One was lost',
      plain: isWhole ? safe : `Both read ${IN_CART}, both added one, and the cart says ${writes}.`,
    });
  };
  slider.addEventListener('input', show);
  choices('race', (index) => {
    state.isQueued = index === 1;
    show();
  });
  show();
};
