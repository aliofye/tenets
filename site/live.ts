import { TRIES } from './client/tries';
import { escaped } from './html';

/** The checks at work on code the reader can change. The page's script fills in what they say. */
export const live = (): string => {
  const tabs = TRIES.map(
    ({ tab }, index) => `<button type="button" role="tab" id="try-${index}" aria-selected="${index === 0}" aria-controls="try">${escaped(tab)}</button>`,
  );
  return `<section class="live" id="break"><div class="try" id="try"><h2>Break a tenet</h2>
<div class="tabs" role="tablist" aria-label="What to break">${tabs.join('')}</div>
<label for="code" id="code-file"></label><textarea id="code" spellcheck="false" autocapitalize="off" autocomplete="off" rows="9">${escaped(TRIES[0]?.wrong ?? '')}</textarea>
<button class="go" id="code-fix" type="button">Fix it</button></div>
<div class="verdict" id="verdict" aria-live="polite"><p class="stamp"></p><ul class="found"></ul></div></section>`;
};
