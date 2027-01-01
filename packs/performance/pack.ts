import { lines, lint, requires } from '../../checks';
import type { Pack, Tenet } from '../../engine/types';
import { typescript } from '../typescript/pack';

const tenets: Tenet[] = [
  {
    id: 'performance/performance-budget',
    says: 'A performance budget holds, and is not raised to pass',
    why: 'A budget raised to pass is a budget gone',
    how: 'Find what grew. Raise one only for a cost the feature is worth, in the commit that adds it, with the reason',
    source: { name: 'MDN, Performance budgets', url: 'https://developer.mozilla.org/en-US/docs/Web/Performance/Guides/Performance_budgets' },
    check: requires({
      when: { pattern: /\b(?:createRoot|hydrateRoot)\(/, files: ['{web}'] },
      needs: {
        pattern: /size-limit|bundlesize|\blimit\b|\bbudgets\b|\bassert\b/,
        files: ['**/package.json', '**/*budget*.json', '**/*lighthouse*', '**/.size-limit*'],
      },
      says: 'this app has no budget: give it one with size-limit or Lighthouse CI, which `bunx tenets setup performance` shows',
    }),
    review: { files: ['**/package.json', '**/*budget*.json', '**/*lighthouse*', '**/.size-limit*'], changes: /\d/ },
    example: { '{web}/main.tsx': 'createRoot(page).render(<App />); // ✗\n' },
  },
  {
    id: 'performance/no-memory-leaks',
    says: 'A page leaves nothing in memory once it is closed',
    why: 'A listener, a timer or a cache still holds a page nobody is on, and a day of use fills the memory',
    how: "Undo in an effect's cleanup whatever the effect began. What the app holds in memory has no budget, since it swings with when the browser last collected garbage: look for what grows and never comes back",
    source: { name: 'Chrome DevTools, Fix memory problems', url: 'https://developer.chrome.com/docs/devtools/memory-problems' },
    check: lint({ 'tenets/effect-cleanup': 'error' }, { ignoreTests: true }),
    review: { changes: /addEventListener|setInterval|observe\(|subscribe|new (?:Map|Set)\(|cache/i },
    example: {
      '{web}/useWidth.ts': `declare const useEffect: (effect: () => unknown, needs: unknown[]) => void;
declare const measure: () => void;

export const useWidth = () => {
  useEffect(() => {
    window.addEventListener('resize', measure); // ✗
  }, []);
};
export const useTidyWidth = () => {
  useEffect(() => {
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, []);
};
`,
    },
  },
  {
    id: 'performance/idle-when-hidden',
    says: 'A page that is hidden, or that nobody touches, does no work',
    why: "It takes battery and heat for nothing, from a timer or an animation that should stop when it isn't seen",
    source: { name: 'Chrome, Page Lifecycle API', url: 'https://developer.chrome.com/blog/page-lifecycle-api' },
    how: 'Stop a timer when `document.visibilityState` is `hidden`. A query stops asking by itself, unless `refetchIntervalInBackground` is on',
    check: lines({ pattern: /\brefetchIntervalInBackground\s*:\s*true\b/ }),
    review: { files: ['{web}'], changes: /setInterval|requestAnimationFrame|refetchInterval|animat|EventSource|WebSocket/i },
    example: { '{web}/orders.ts': 'export const orders = { refetchInterval: 5000, refetchIntervalInBackground: true }; // ✗\n' },
  },
  {
    id: 'performance/code-splitting',
    says: "A screen's code loads with the screen",
    why: 'People wait at the start for what they may never open',
    how: 'Import it with `lazy`, and look at what a package weighs before adding it',
    source: { name: 'web.dev, Code splitting', url: 'https://web.dev/articles/reduce-javascript-payloads-with-code-splitting' },
    check: requires({
      when: { pattern: /\bcreate(?:Browser|Hash)?Router\(|<Routes\b/, files: ['{web}'] },
      needs: { pattern: /\blazy\s*[:(]|\bimport\(|\blazy(?:RouteComponent|Route)\b|autoCodeSplitting/, files: ['.'] },
      says: 'every screen loads at the start',
    }),
    review: { files: ['{web}'], changes: /\bimport\b/ },
    example: { '{web}/router.tsx': 'export const router = createBrowserRouter(routes); // ✗\n' },
  },
  {
    id: 'performance/no-premature-optimization',
    says: 'Measure before making something faster, and after',
    why: 'Most guesses about what is slow are wrong',
    how: "If the number didn't move, take the change out",
    source: { name: 'Knuth, on premature optimization', url: 'https://en.wikipedia.org/wiki/Program_optimization#When_to_optimize' },
    review: { changes: /useMemo|useCallback|\bmemo\(|cache|memoiz/i },
  },
];

export const performance = (): Pack => ({
  name: 'performance',
  about: 'What a web app costs: how fast it starts, what its pages leak, and what it does at rest',
  directory: import.meta.dirname,
  needs: [typescript()],
  tenets,
});
