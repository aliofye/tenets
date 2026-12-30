import { TRIES } from './client/tries';
import { escaped } from './html';

/** Glass that shows its cracks when the code is broken. */
const PANE = `<svg viewBox="0 0 400 400" preserveAspectRatio="none" aria-hidden="true"><path class="s1" d="M0 0H190L150 170L0 130Z"/><path class="s2" d="M190 0H400V150L150 170Z"/><path class="s3" d="M0 130L150 170L210 400H0Z"/><path class="s0" d="M150 170L400 150V400H210Z"/><path class="crack" d="M400 40L318 96L336 150L262 206L286 268L214 322L226 400M262 206L176 246L118 236L0 262M336 150L400 178M286 268L352 300L400 372"/></svg>`;

/** The checks at work on code the reader can change. The page's script fills in what they say. */
export const live = (): string => {
  const tabs = TRIES.map(
    ({ tab }, index) => `<button type="button" role="tab" id="try-${index}" aria-selected="${index === 0}" aria-controls="try">${escaped(tab)}</button>`,
  );
  return `<section class="band live" id="try-it"><h2>Break one</h2>
<div class="tabs" role="tablist" aria-label="What to break">${tabs.join('')}</div>
<div class="try" id="try" role="tabpanel"><div class="editor"><label for="code" id="code-file"></label>
<textarea id="code" spellcheck="false" autocapitalize="off" autocomplete="off" rows="9">${escaped(TRIES[0]?.wrong ?? '')}</textarea></div>
<div class="verdict" id="verdict" aria-live="polite">${PANE}<p class="stamp"></p><ul class="found"></ul><button class="go" id="code-fix" type="button">Fix it</button></div></div></section>`;
};
