import { find, findAll } from './dom';

/** The pack whose window is chosen. */
export const chosenPack = (): string | undefined => find('[data-window][aria-pressed=true]').dataset.window;

const choose = (name: string) => {
  find<HTMLInputElement>('#find').value = '';
  for (const button of findAll('[data-window]')) button.setAttribute('aria-pressed', String(button.dataset.window === name));
  for (const pack of findAll('[data-pack]')) pack.hidden = pack.id !== name;
  for (const tenet of findAll('[data-tenet]')) tenet.hidden = false;
};

/** Shows what the address names: a pack, or a tenet opened in its pack. */
const follow = () => {
  const named = document.querySelector<HTMLElement>(`[id="${CSS.escape(location.hash.slice(1))}"]`);
  const pack = named?.closest<HTMLElement>('[data-pack]');
  if (!named || !pack) return;
  choose(pack.id);
  const more = named.querySelector('details');
  if (more && named !== pack) more.open = true;
  named.scrollIntoView();
};

export const startWindows = () => {
  for (const button of findAll('[data-window]'))
    button.addEventListener('click', () => {
      choose(button.dataset.window ?? '');
    });
  addEventListener('hashchange', follow);
  follow();
};
