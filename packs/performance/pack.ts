import type { Pack, Tenet } from '../../engine/types';
import { typescript } from '../typescript/pack';

const tenets: Tenet[] = [
  {
    id: 'performance/performance-budget',
    says: 'A performance budget holds, and is not raised to pass',
    why: 'A budget raised to pass is a budget gone',
    how: 'Find what grew. Raise one only for a cost the feature is worth, in the commit that adds it, with the reason',
    source: { name: 'MDN, Performance budgets', url: 'https://developer.mozilla.org/en-US/docs/Web/Performance/Guides/Performance_budgets' },
  },
  {
    id: 'performance/no-memory-leaks',
    says: 'A page leaves nothing in memory once it is closed',
    why: 'A listener, a timer or a cache still holds a page nobody is on, and a day of use fills the memory',
    how: "Undo in an effect's cleanup whatever the effect began. What the app holds in memory has no budget, since it swings with when the browser last collected garbage: look for what grows and never comes back",
    source: { name: 'Chrome DevTools, Fix memory problems', url: 'https://developer.chrome.com/docs/devtools/memory-problems' },
  },
  {
    id: 'performance/idle-when-hidden',
    says: 'A page that is hidden, or that nobody touches, does no work',
    why: "It takes battery and heat for nothing, from a timer or an animation that should stop when it isn't seen",
    source: { name: 'Chrome, Page Lifecycle API', url: 'https://developer.chrome.com/blog/page-lifecycle-api' },
  },
  {
    id: 'performance/code-splitting',
    says: "A screen's code loads with the screen",
    why: 'People wait at the start for what they may never open',
    how: 'Import it with `lazy`, and look at what a package weighs before adding it',
    source: { name: 'web.dev, Code splitting', url: 'https://web.dev/articles/reduce-javascript-payloads-with-code-splitting' },
  },
  {
    id: 'performance/no-premature-optimization',
    says: 'Measure before making something faster, and after',
    why: 'Most guesses about what is slow are wrong',
    how: "If the number didn't move, take the change out",
    source: { name: 'Knuth, on premature optimization', url: 'https://en.wikipedia.org/wiki/Program_optimization#When_to_optimize' },
  },
];

export const performance = (): Pack => ({
  name: 'performance',
  about: 'What a web app costs: how fast it starts, what its pages leak, and what it does at rest',
  directory: import.meta.dirname,
  needs: [typescript()],
  tenets,
});
