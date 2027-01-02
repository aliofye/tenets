import { lines, lint } from '../../checks';
import type { Pack, Source, Tenet } from '../../engine/types';
import { eslint } from '../sources';
import { typescript } from '../typescript/pack';

const nielsen = (name: string, page: string): Source => ({ name: `Nielsen Norman Group, ${name}`, url: `https://www.nngroup.com/articles/${page}/` });
const SCREENS = ['**/*.tsx', '**/*.jsx'];
/** A component shown by itself, to whoever builds the app. */
const STORIES = ['**/*.stories.tsx', '**/*.stories.jsx'];

/** A colour by its looks instead of by what it is for: `bg-red-500`, `text-white`, `border-[#eee]`. A see-through `bg-black/50` is a shade over what is there, in any theme. */
const RAW_COLOUR =
  /(?<![\w-])(?!bg-black\/)(?:bg|text|border(?:-[xytrblse])?|ring|ring-offset|shadow|accent|caret|placeholder|decoration|fill|stroke|outline|divide|from|via|to)-(?:white|black|\[(?:#|rgb|hsl|oklch)|(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d{2,3})(?![\w-]*\()/;

const tenets: Tenet[] = [
  {
    id: 'ui-design/visibility-of-system-status',
    says: 'Whatever a person does is answered at once, and they see when it is under way, done or failed',
    why: 'They press again when nothing seems to happen, and do it twice',
    how: 'Show that a button is busy, and take no second press while it is. Then show the result where they are looking',
    source: [
      nielsen('10 Usability Heuristics: Visibility of System Status', 'ten-usability-heuristics'),
      nielsen('Response Times: The 3 Important Limits', 'response-times-3-important-limits'),
    ],
    review: { files: SCREENS, changes: /onClick|onSubmit|action=|mutat|isPending/ },
  },
  {
    id: 'ui-design/user-control-and-freedom',
    says: 'What cannot be taken back asks first, and the rest can be undone',
    why: 'Everyone presses the wrong button one day. Who is asked every time stops reading the question',
    how: 'Offer undo where you can. Otherwise ask in a dialog of the app itself that names what goes, with a button that says what it does, such as "Delete link". `confirm()` and `alert()` of the browser say neither',
    source: [nielsen('Confirmation Dialogs', 'confirmation-dialog'), eslint('no-alert')],
    check: lint({ 'no-alert': 'error' }, { files: SCREENS, ignores: STORIES, ignoreTests: true }),
    review: { files: SCREENS, changes: /delete|remove|discard|reset|cancel/i },
    example: {
      'web/Remove.tsx':
        'export const Remove = ({ remove }: { remove: () => void }) => (\n  <button\n    type="button"\n    onClick={() => {\n      if (confirm(\'Sure?\')) remove(); // ✗\n    }}\n  >\n    Delete link\n  </button>\n);\n',
    },
  },
  {
    id: 'ui-design/error-messages',
    says: 'An error is shown beside what caused it, in plain words, and what was typed is still there',
    why: 'They otherwise have to guess what went wrong, and type it all again',
    how: 'Say what happened and what to do now. Empty a form only once it worked',
    source: nielsen('Error-Message Guidelines', 'error-message-guidelines'),
    review: { files: SCREENS, changes: /error|catch|invalid|reset\(|setValue|set[A-Z]\w*\(''\)/i },
  },
  {
    id: 'ui-design/design-tokens',
    says: 'A colour is named for what it is for, and has its value in the theme',
    why: 'The same button otherwise has three reds, and dark mode misses the one nobody thought of',
    how: 'Use the names of the theme, such as `bg-primary`, `text-muted-foreground` and `border-destructive`. Add one in the CSS when none fits',
    source: [
      { name: 'Design Tokens Community Group, Glossary', url: 'https://www.designtokens.org/glossary/#design-token' },
      { name: 'shadcn/ui, Theming', url: 'https://ui.shadcn.com/docs/theming' },
    ],
    check: lines({ pattern: RAW_COLOUR, files: SCREENS }),
    example: {
      'web/Shade.tsx':
        'export const Shade = () => <div className="fixed inset-0 bg-black/50" />;\nexport const Pale = () => <p className="text-white/70">Saved</p>; // ✗\n',
      'web/Save.tsx': `export const Save = () => <button type="button" className="rounded-md bg-blue-600 px-3">Save</button>; // ✗
export const Own = () => <button type="button" className="border-[#e5e5e5]">Save</button>; // ✗
export const Kept = () => <button type="button" className="bg-primary text-primary-foreground border-transparent">Save</button>;
export const Side = () => <button type="button" className="border-t-red-500">Save</button>; // ✗
`,
    },
  },
  {
    id: 'ui-design/visual-hierarchy',
    says: 'A screen shows what matters most first, by size, contrast and grouping',
    why: 'When everything stands out, people have to read all of it to find the one thing they came for',
    how: 'One heading, and one main button for what people come to do. The others are quieter, and one that deletes is quietest until it is asked for. What belongs together is closer together than what does not',
    source: nielsen('Visual Hierarchy in UX', 'visual-hierarchy-ux-definition'),
    review: { files: SCREENS, changes: /className|<h[1-6]|variant=/ },
  },
  {
    id: 'ui-design/responsive-design',
    says: 'A screen fits the window it is in, whatever is on it, and never scrolls sideways',
    why: 'On a phone half of it is otherwise out of sight, and one long name pushes the buttons off the page',
    how: 'Let columns stack on a narrow window, give no box a fixed width, and have long text wrap or end in "…", with `min-w-0` on what holds it. A wide table scrolls inside itself',
    source: { name: 'web.dev, Responsive web design basics', url: 'https://web.dev/articles/responsive-web-design-basics' },
    review: { files: SCREENS, changes: /className|style=|<table|<Table/ },
  },
];

export const uiDesign = (): Pack => ({
  name: 'ui-design',
  about: 'What makes a screen clear: the usability heuristics, design tokens, hierarchy and narrow windows',
  directory: import.meta.dirname,
  needs: [typescript()],
  tenets,
});
