import { TRIES } from './client/tries';
import { escaped } from './html';

/** The checks at work on code the reader can change. The page's script fills in what they say. */
export const live = (): string => {
  const tabs = TRIES.map(
    ({ tab }, index) => `<button type="button" role="tab" id="try-${index}" aria-selected="${index === 0}" aria-controls="try">${escaped(tab)}</button>`,
  );
  return `<section class="band live" id="try-it"><h2>Break one</h2>
<p class="lead">The checks run right here, on what you type. Fix the code, or make it worse.</p>
<div class="tabs" role="tablist" aria-label="What to break">${tabs.join('')}</div>
<div class="try" id="try" role="tabpanel"><div class="editor"><label for="code" id="code-file"></label>
<textarea id="code" spellcheck="false" autocapitalize="off" autocomplete="off" rows="9">${escaped(TRIES[0]?.wrong ?? '')}</textarea>
<button class="go" id="code-fix" type="button">Fix it</button></div>
<div class="verdict" id="verdict" aria-live="polite"><p class="stamp"></p><p class="says"></p><p class="why"></p><ul class="found"></ul><p class="how"></p></div></div></section>`;
};
