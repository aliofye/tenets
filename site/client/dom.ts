/** The element of one kind that a selector finds, which the page always has. */
export const findA = <Kind extends HTMLElement>(kind: new () => Kind, selector: string): Kind => {
  const found = document.querySelector(selector);
  if (!(found instanceof kind)) {
    throw new Error(`The page has no ${selector}`);
  }
  return found;
};

export const find = (selector: string): HTMLElement => findA(HTMLElement, selector);

export const findAll = <Kind extends Element = HTMLElement>(selector: string): Kind[] => [...document.querySelectorAll<Kind>(selector)];

export const isStill = (): boolean => matchMedia('(prefers-reduced-motion: reduce)').matches;
