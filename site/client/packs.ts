import { find, findA, findAll } from './dom';

/** Whether a text holds every word asked for, in any order. */
export const holds = (text: string, asked: string): boolean => {
  const all = text.toLowerCase();
  return asked
    .toLowerCase()
    .split(/\s+/)
    .every((word) => all.includes(word));
};

const search = () => findA(HTMLInputElement, '#find');

const choose = (name: string) => {
  search().value = '';
  for (const button of findAll('[data-choose]')) {
    button.setAttribute('aria-pressed', String(button.dataset.choose === name));
  }
  for (const pack of findAll('[data-pack]')) {
    pack.hidden = pack.id !== name;
  }
  for (const tenet of findAll('[data-tenet]')) {
    tenet.hidden = false;
  }
  find('#none').hidden = true;
};

/** Shows the tenets that hold what is asked for, whatever pack they are in, or the chosen pack when nothing is asked. */
const showFound = () => {
  const asked = search().value.trim();
  if (!asked) {
    choose(find('[data-choose][aria-pressed=true]').dataset.choose ?? '');
    return;
  }
  const packs = findAll('[data-pack]');
  for (const pack of packs) {
    const tenets = [...pack.querySelectorAll<HTMLElement>('[data-tenet]')];
    for (const tenet of tenets) {
      tenet.hidden = !holds(`${tenet.id} ${tenet.textContent}`, asked);
    }
    pack.hidden = tenets.every((tenet) => tenet.hidden === true);
  }
  find('#none').hidden = packs.some((pack) => pack.hidden !== true);
};

/** Shows what the address names: a pack, or a tenet opened in its pack. */
const follow = () => {
  const named = document.querySelector<HTMLElement>(`[id="${CSS.escape(location.hash.slice(1))}"]`);
  const pack = named?.closest<HTMLElement>('[data-pack]');
  if (!named || !pack) {
    return;
  }
  choose(pack.id);
  const more = named.querySelector('details');
  if (more && named !== pack) {
    more.open = true;
  }
  named.scrollIntoView();
};

/** Lets the reader choose a pack, look for a tenet, and follow a link to one. */
export const startPacks = () => {
  for (const button of findAll('[data-choose]')) {
    button.addEventListener('click', () => {
      choose(button.dataset.choose ?? '');
      find('#packs').scrollIntoView();
    });
  }
  search().addEventListener('input', showFound);
  addEventListener('hashchange', follow);
  follow();
};
