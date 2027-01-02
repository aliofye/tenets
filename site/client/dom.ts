/** The element a selector finds, which the page always has. */
// eslint-disable-next-line typescript/no-unnecessary-type-parameters -- as with querySelector, the caller says what it asks for.
export const find = <Kind extends Element = HTMLElement>(selector: string): Kind => {
  const found = document.querySelector<Kind>(selector);
  if (!found) {
    throw new Error(`The page has no ${selector}`);
  }
  return found;
};

export const findAll = <Kind extends Element = HTMLElement>(selector: string): Kind[] => [...document.querySelectorAll<Kind>(selector)];

export const isStill = (): boolean => matchMedia('(prefers-reduced-motion: reduce)').matches;
