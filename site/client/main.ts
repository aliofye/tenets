import { find, findAll } from './dom';
import { startLive } from './live';
import { startRose } from './rose';
import { chosenPack, startWindows } from './windows';

/** Shows the tenets that hold every word asked for, whatever pack they are in, or the chosen pack when nothing is asked. */
const showOnly = (asked: string) => {
  const words = asked.toLowerCase().split(/\s+/).filter(Boolean);
  const packs = findAll('[data-pack]');
  for (const pack of packs) {
    const tenets = [...pack.querySelectorAll<HTMLElement>('[data-tenet]')];
    for (const tenet of tenets) {
      const text = `${tenet.id} ${tenet.textContent}`.toLowerCase();
      tenet.hidden = !words.every((word) => text.includes(word));
    }
    pack.hidden = words.length > 0 ? tenets.every((tenet) => tenet.hidden) : pack.id !== chosenPack();
  }
  find('#none').hidden = packs.some((pack) => !pack.hidden);
};

/** Puts the command in the clipboard, and says how that went on the button. */
const copy = async (button: HTMLElement) => {
  const said = button.querySelector('span');
  if (!said) return;
  try {
    await navigator.clipboard.writeText(button.dataset.copy ?? '');
    said.textContent = 'Copied';
  } catch (error) {
    console.warn('The browser did not let the page copy', error);
    said.textContent = 'Failed';
  }
  setTimeout(() => {
    said.textContent = 'Copy';
  }, 1600);
};

const search = find<HTMLInputElement>('#find');
search.addEventListener('input', () => showOnly(search.value));
for (const button of findAll('[data-copy]'))
  button.addEventListener('click', () => {
    void copy(button);
  });
startWindows();
startRose();
startLive();
