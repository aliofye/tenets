import { startArch } from './arch';
import { find, findAll } from './dom';
import { startFailure } from './failure';
import { startGateway } from './gateway';
import { startLive } from './live';
import { startRace } from './race';

/** Shows the tenets that hold every word asked for, and the packs that have one. */
const showOnly = (asked: string) => {
  const words = asked.toLowerCase().split(/\s+/).filter(Boolean);
  const packs = findAll('[data-pack]');
  for (const pack of packs) {
    const tenets = [...pack.querySelectorAll<HTMLElement>('[data-tenet]')];
    for (const tenet of tenets) {
      const text = `${tenet.id} ${tenet.textContent}`.toLowerCase();
      tenet.hidden = !words.every((word) => text.includes(word));
    }
    pack.hidden = words.length > 0 && tenets.every((tenet) => tenet.hidden);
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
startArch();
startLive();
startRace();
startGateway();
startFailure();
