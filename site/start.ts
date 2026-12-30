import { code, command } from './html';

const CONFIG = `import { defineTenets } from '@aliofye/tenets';
import { lines } from '@aliofye/tenets/checks';
import { hono, reactWeb, style } from '@aliofye/tenets/packs';

export default defineTenets({
  packs: [reactWeb(), hono(), style({ functionLines: 50 })],
  // You keep your routes somewhere else
  folders: { routes: 'server/api' },
  // You don't hold to one, or not everywhere yet
  rules: {
    'style/no-let': { severity: 'off', reason: 'we like let' },
    'typescript/no-explicit-any': {
      ignores: { 'server/old': 'gone by spring' },
    },
  },
  // One of your own
  tenets: [
    {
      id: 'shop/prices-in-cents',
      says: 'A price is a whole number of cents',
      why: 'Parts of a cent get lost in sums',
      check: lines({ pattern: /parseFloat\\(.*price/i }),
    },
  ],
});`;

const STEPS = [
  {
    title: 'Start a project',
    text: 'You get types, lint, formatting, tests, git hooks and agent guides, all set up.',
    run: 'bunx github:aliofye/tenets new my-app react-web hono',
  },
  {
    title: 'Or bring it to one you have',
    text: 'Your own files stay as they are. AGENTS.md gets one new section.',
    run: 'bunx github:aliofye/tenets add react-web hono',
  },
  { title: 'Too much is broken at once?', text: 'Let past what is there today. From then on, each count may only go down.', run: 'bunx tenets baseline' },
];

export const start = (): string => `<section class="band start" id="start"><h2>Start with one command</h2>
<div class="steps">${STEPS.map(({ title, text, run }) => `<div><h3>${title}</h3><p>${text}</p>${command(run)}</div>`).join('')}</div></section>`;

export const yours = (): string => `<section class="band yours" id="yours"><div><h2>They are your tenets</h2>
<p>Every pack is a place to start. Say where you keep things, leave out what you don't believe, and give the reason. When a file no longer needs ignoring, the check tells you.</p>
<p>A tenet of your own is an object with a sentence and a reason. The checks the packs use are yours too: what may import what, lines that must not appear, names, and any lint rule.</p>
<p>The tools can be swapped as well. Linting, formatting, types, tests and unused code are each a job, and another tool can take one over.</p></div>
${code(CONFIG)}</section>`;
