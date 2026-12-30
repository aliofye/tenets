/** The element a selector finds, which the page always has. */
// eslint-disable-next-line typescript/no-unnecessary-type-parameters -- as with querySelector, the caller says what it asks for.
export const find = <Kind extends Element = HTMLElement>(selector: string): Kind => {
  const found = document.querySelector<Kind>(selector);
  if (!found) throw new Error(`The page has no ${selector}`);
  return found;
};

export const findAll = <Kind extends Element = HTMLElement>(selector: string): Kind[] => [...document.querySelectorAll<Kind>(selector)];

export const isStill = (): boolean => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Presses one button of a group, and tells which. */
export const choices = (name: string, choose: (index: number) => void) => {
  const buttons = findAll<HTMLButtonElement>(`[data-${name}]`);
  for (const [index, button] of buttons.entries())
    button.addEventListener('click', () => {
      for (const other of buttons) other.setAttribute('aria-pressed', String(other === button));
      choose(index);
    });
};

/** What came of it, said loudly: a painted verdict, then a plain sentence. */
export const say = (place: HTMLElement, { good, loud, plain }: { good: boolean; loud: string; plain: string }) => {
  const stamp = document.createElement('b');
  stamp.className = `block ${good ? 'mint' : 'white'}`;
  stamp.textContent = loud;
  place.replaceChildren(stamp, ` ${plain}`);
};
