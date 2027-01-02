import { inBackground } from '../../helpers/background';
import { startChant } from './chant';
import { findAll } from './dom';
import { startLive } from './live';
import { startPacks } from './packs';
import { startRotator } from './rotator';

/** Puts the command in the clipboard, and says how that went on the button. */
const copy = async (button: HTMLElement) => {
  const said = button.querySelector('span');
  if (!said) {
    return;
  }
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

for (const button of findAll('[data-copy]')) {
  button.addEventListener('click', () => {
    inBackground('The copy', copy(button));
  });
}
startPacks();
startRotator();
startChant();
startLive();
