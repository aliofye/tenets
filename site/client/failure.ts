import { code } from '../html';
import { choices, find, isStill, say } from './dom';
import { ENDS } from './scenes';

const ROLL = [
  { x: -30, y: 38 },
  { x: 310, y: 88 },
];

const moved = (across: number, down: number) => `translate(${across}px, ${down}px)`;

/** Rolls the failure down its ramp, to where the chosen code sends it. */
const roll = async (index: number) => {
  const end = ENDS[index];
  if (!end) return;
  const outcome = find('#end-outcome');
  outcome.textContent = '';
  find('#end-code').innerHTML = code(end.code);
  for (const goal of ['#log', '#person']) find(goal).classList.remove('hit');
  const [, over = 0, last = 0] = end.path;
  const [, high = 0, low = 0] = end.down;
  const ball = find<SVGCircleElement>('#ball');
  for (const before of ball.getAnimations()) before.cancel();
  const frames = [
    ...ROLL.map(({ x, y }, step) => ({ transform: moved(x, y), offset: step * 0.55, easing: 'ease-in' })),
    { transform: moved(over, high), offset: 0.78, easing: 'ease-in' },
    { transform: moved(last, low), offset: 1 },
  ];
  const played = ball.animate(frames, { duration: isStill() ? 1 : 1300, fill: 'forwards' });
  try {
    await played.finished;
  } catch {
    // Dropped: another end was chosen before this one was reached, and that one tells its own.
    return;
  }
  if (end.good) find(index === 1 ? '#log' : '#person').classList.add('hit');
  say(outcome, end);
};

export const startFailure = () => {
  choices('end', (index) => {
    void roll(index);
  });
  // Waits to be seen, since it plays only once by itself.
  const seen = new IntersectionObserver(
    (entries) => {
      if (!entries.some(({ isIntersecting }) => isIntersecting)) return;
      seen.disconnect();
      void roll(0);
    },
    { threshold: 0.6 },
  );
  seen.observe(find('#drop'));
};
