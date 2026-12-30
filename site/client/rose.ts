import { find, findAll, isStill } from './dom';

const EVERY_MS = 3200;

/** Lights a pane, and says its tenet in the middle of the window. */
const light = (panes: HTMLElement[], pane: HTMLElement) => {
  for (const other of panes) other.classList.toggle('lit', other === pane);
  const says = find<HTMLAnchorElement>('#says');
  const [name, text] = [document.createElement('b'), document.createElement('span')];
  name.textContent = pane.dataset.packName ?? '';
  text.textContent = pane.dataset.says ?? '';
  says.href = `#${pane.dataset.pane ?? 'packs'}`;
  says.replaceChildren(name, text);
};

/** The round window: it lights a pane now and then by itself, until someone points at one. */
export const startRose = () => {
  const panes = findAll('[data-pane]');
  const any = () => {
    const pane = panes[Math.floor(Math.random() * panes.length)];
    if (pane) light(panes, pane);
  };
  const timer = isStill() ? undefined : setInterval(any, EVERY_MS);
  for (const pane of panes)
    for (const event of ['pointerenter', 'click'])
      pane.addEventListener(event, () => {
        clearInterval(timer);
        light(panes, pane);
      });
};
