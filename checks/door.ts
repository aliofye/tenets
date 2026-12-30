import type { Check, Place } from '../engine/types';
import { imports } from './imports';
import { lines } from './lines';

/**
 * One way in to something the rest of the project should not depend on: an outside system, a vendor's package, or a piece of
 * work that must happen in one place. Only what is behind the door knows it, so only that changes when it does.
 */
export type Door = {
  /** What is behind it. A folder's own files always may. */
  to?: Place;
  /** Only these values of it, when the rest is free to use. */
  taking?: string[];
  /** Who may go through. */
  from: Place[];
  /** The words that give it away. Code and prompts elsewhere never say them, comments aside. */
  words?: RegExp;
  /** The words that give it away in a prompt, besides those. */
  promptWords?: RegExp;
  /** Where the words may also be, though nothing there goes through. */
  spokenIn?: Place[];
};

export const door = ({ to, taking, from, words, promptWords, spokenIn = [] }: Door): Check[] => {
  const inside = [...(to === undefined ? [] : [to]), ...from];
  const outside = [...inside, ...spokenIn];
  const within = ['{prompts}/**/*.md'];
  return [
    ...(to === undefined ? [] : [imports({ from: ['.'], outside: inside, never: [to], ...(taking ? { taking } : {}) })]),
    ...(words ? [lines({ find: words, outside }), lines({ find: words, within, outside, inTexts: true })] : []),
    ...(promptWords ? [lines({ find: promptWords, within, outside, inTexts: true })] : []),
  ];
};
