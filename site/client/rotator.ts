import { findA, isStill } from './dom';
import { SINS } from './sins';

const EVERY = 2600;

/** The same items in an order of chance. `chance` gives a number from 0 up to 1 for each. */
export const shuffled = <Item>(items: Item[], chance: () => number): Item[] =>
  items
    .map((item) => ({ item, at: chance() }))
    .toSorted((one, two) => one.at - two.at)
    .map(({ item }) => item);

/** Names what breaks each tenet in turn, all of them before any comes again. It waits while the reader points at one. */
export const startRotator = () => {
  if (isStill()) {
    return;
  }
  const link = findA(HTMLAnchorElement, '#sin');
  const first = link.hash.slice(1);
  const rest = shuffled(
    Object.entries(SINS).filter(([id]) => id !== first),
    Math.random,
  );
  const all = [...rest, [first, link.textContent] as const];
  const turn = { at: 0 };
  setInterval(() => {
    if (document.hidden || link.matches(':hover, :focus')) {
      return;
    }
    const [id, sin] = all[turn.at % all.length] ?? [first, ''];
    link.textContent = sin;
    link.href = `#${id}`;
    turn.at += 1;
  }, EVERY);
};
