/**
 * What a page gains for good over a few looks at its memory. A leak grows in every stretch between two looks, but for one in
 * which the browser may tidy up, so the least gain but one counts for all. A page that only fills gains in the first alone.
 */
export const steadyGain = (looks: number[]): number => {
  const gains = looks.slice(1).map((look, index) => look - (looks[index] ?? look));
  const [least = 0, next = least] = gains.toSorted((one, two) => one - two);
  return Math.max(0, next) * gains.length;
};
