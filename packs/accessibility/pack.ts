import { lines, lint, requires } from '../../checks';
import type { Pack, Tenet } from '../../engine/types';
import { wcag } from '../sources';
import { typescript } from '../typescript/pack';
import { faintPairs } from './contrast';
import { hiddenFocus } from './focus';

/** What a project's own fields are mostly called. */
const CONTROLS = ['*Input', '*Select', '*Textarea', '*Checkbox', '*Switch', '*Radio', '*Slider', '*Field', '*Picker'];
/** What takes no name, or has it from elsewhere, such as a label. */
const UNNAMED = ['td', 'th', 'tr', 'option', 'audio', 'canvas', 'embed', 'input', 'textarea', 'video'];

/** What the linter sees in the markup. */
const checked: Tenet[] = [
  {
    id: 'accessibility/keyboard',
    says: 'Everything works from the keyboard, in the order it is read',
    why: 'Some people have no mouse, and some hear the page instead of seeing it',
    how: 'Use the native element (`button`, `a`, `select`): it takes focus and keys by itself. Never set a `tabIndex` above 0',
    sign: 'you cannot finish a task with Tab, Enter, the arrows and Escape',
    source: wcag('Keyboard', 'keyboard'),
    check: lint({
      'jsx-a11y/click-events-have-key-events': 'error',
      'jsx-a11y/no-static-element-interactions': 'error',
      'jsx-a11y/tabindex-no-positive': 'error',
      // What scrolls takes focus, so that the arrows can move it.
      'jsx-a11y/no-noninteractive-tabindex': ['error', { tags: ['pre', 'section'], roles: ['tabpanel', 'region', 'log', 'group'] }],
    }),
    example: {
      'web/Press.tsx': `declare const open: () => void;

export const Press = () => <div onClick={open}>Open</div>; // ✗ no key opens it
export const First = () => <button type="button" tabIndex={3}>Open</button>; // ✗ jumps the queue
export const Stop = () => <p tabIndex={0}>Read me</p>; // ✗ a stop with nothing to do
export const Fine = () => <button type="button" onClick={open}>Open</button>;
export const Scrolls = () => <div role="region" aria-label="Orders" tabIndex={0}>…</div>;
export const Code = () => <pre tabIndex={0}>…</pre>;
`,
    },
  },
  {
    id: 'accessibility/text-alternatives',
    says: 'Whatever is not text has a text that says the same',
    why: 'Who cannot see it, or hear it, gets the text instead',
    how: 'Say what a picture is there for. One that only decorates has `alt=""`',
    source: wcag('Non-text Content', 'non-text-content'),
    check: lint({ 'jsx-a11y/alt-text': 'error', 'jsx-a11y/iframe-has-title': 'error', 'jsx-a11y/media-has-caption': 'error' }),
    example: {
      'web/Media.tsx': `export const Logo = () => <img src="/logo.png" />; // ✗ says nothing to who can't see it
export const Map = () => <iframe src="/map" />; // ✗
export const Talk = () => <video src="/talk.mp4" />; // ✗ no captions
export const Line = () => <img src="/line.png" alt="" />;
`,
    },
  },
  {
    id: 'accessibility/name-role-value',
    says: 'Everything a person can use has a name, and says what it is',
    why: 'A screen reader says "button", and nobody knows which',
    how: 'Tie a label to each field, and give a button that is only an icon an `aria-label`',
    source: [wcag('Name, Role, Value', 'name-role-value'), wcag('Labels or Instructions', 'labels-or-instructions')],
    check: lint({
      'jsx-a11y/anchor-has-content': 'error',
      'jsx-a11y/anchor-ambiguous-text': 'error',
      'jsx-a11y/heading-has-content': 'error',
      'jsx-a11y/label-has-associated-control': ['error', { controlComponents: CONTROLS }],
      'jsx-a11y/control-has-associated-label': ['error', { ignoreElements: UNNAMED }],
    }),
    example: {
      'web/Names.tsx': `export const Nameless = () => <a href="/orders" />; // ✗
export const Vague = () => <a href="/orders">Learn more</a>; // ✗ about what?
export const Heading = () => <h2 />; // ✗
export const Label = () => <label>Name</label>; // ✗ of which field?
export const Icon = () => <button type="button"><svg aria-hidden="true" /></button>; // ✗
export const Field = () => <label>Name <input name="name" /></label>;
export const Own = () => <label>Name <TextInput name="name" /></label>;
export const Empty = () => <tr><td /></tr>;
export const Close = () => <button type="button" aria-label="Close"><svg aria-hidden="true" /></button>;
`,
    },
  },
  {
    id: 'accessibility/no-bad-aria',
    says: 'ARIA is used only where HTML has no element for it, and then rightly',
    why: 'A role is a promise of how it behaves, and a wrong one is worse than none',
    how: 'Use the native element first. For a menu, tabs or a dialog, take a component that is built for it, or follow its pattern in the ARIA guide',
    source: { name: 'W3C, ARIA Authoring Practices: No ARIA is better than bad ARIA', url: 'https://www.w3.org/WAI/ARIA/apg/practices/read-me-first/' },
    check: lint({
      'jsx-a11y/aria-role': 'error',
      'jsx-a11y/aria-props': 'error',
      'jsx-a11y/aria-proptypes': 'error',
      'jsx-a11y/role-has-required-aria-props': 'error',
      'jsx-a11y/no-aria-hidden-on-focusable': 'error',
      // It wants an `<output>` for `role="status"`, and an `<img>` for a drawing in `<svg>`.
      'jsx-a11y/prefer-tag-over-role': 'off',
    }),
    example: {
      'web/Aria.tsx': `export const Role = () => <p role="buton">Open</p>; // ✗ no such role
export const Prop = () => <p aria-labeledby="title">Open</p>; // ✗ no such attribute
export const Value = () => <p aria-hidden="yes">Open</p>; // ✗ takes true or false
export const Lacks = () => <span role="checkbox" />; // ✗ checked, or not?
export const Hidden = () => <button type="button" aria-hidden="true">Open</button>; // ✗ takes focus, and says nothing
export const Fine = () => <nav aria-labelledby="title" />;
export const Saved = () => <p role="status">Saved</p>;
`,
    },
  },
  {
    id: 'accessibility/page-language',
    says: 'The page says which language it is in',
    why: 'A screen reader picks its voice by it, and reads nonsense in the wrong one',
    source: wcag('Language of Page', 'language-of-page'),
    check: [lint({ 'jsx-a11y/html-has-lang': 'error' }), lines({ pattern: /<html(?![^>]*\slang=)[^>]*>/, files: ['**/*.html'], inTexts: true })],
    example: {
      'web/index.html': '<!doctype html>\n<html> <!-- ✗ -->\n',
      'web/about.html': '<!doctype html>\n<html lang="en">\n',
      'web/Page.tsx': 'export const Page = () => <html />; // ✗\nexport const Fine = () => <html lang="en" />;\n',
    },
  },
];

/** What only someone who looks at the page can tell. */
const seen: Tenet[] = [
  {
    id: 'accessibility/focus-visible',
    says: 'You can see where the focus is',
    why: 'Whoever uses the keyboard is otherwise lost on the page',
    how: 'Style `:focus-visible`, and never take an outline away without putting something as clear in its place',
    source: wcag('Focus Visible', 'focus-visible'),
    // Another file, or the element around it, may show the focus.
    severity: 'warn',
    check: lines({ pattern: hiddenFocus, files: ['**/*.css', '**/*.tsx', '**/*.jsx'], inTexts: true }),
    review: { files: ['**/*.css', '**/*.tsx'], changes: /outline|focus|\bring-/ },
    example: {
      'web/bad.css': '.button:focus {\n  outline: none; /* ✗ */\n}\n',
      'web/good.css': '.button {\n  outline: none;\n}\n.button:focus-visible {\n  outline: 2px solid blue;\n}\n',
      'web/Open.tsx': 'export const Open = () => <button type="button" className="outline-none" />; // ✗\n',
      'web/Save.tsx': 'export const Save = () => <button type="button" className="outline-none focus-visible:ring-2" />;\n',
    },
  },
  {
    id: 'accessibility/contrast',
    says: 'Text stands out from what is behind it by 4.5 to 1, and large text by 3 to 1',
    why: 'Pale grey on white is unreadable for many, and for everyone in the sun',
    how: 'Settle it in the theme, in light and in dark, so no screen has to think of it. Never tell things apart by colour alone',
    source: [wcag('Contrast (Minimum)', 'contrast-minimum'), wcag('Use of Color', 'use-of-color')],
    check: lines({ pattern: faintPairs, files: ['**/*.css'], inTexts: true }),
    review: { files: ['**/*.css', '**/*.tsx'], changes: /colou?r|foreground|\b(?:text|bg)-/ },
    example: {
      'web/theme.css':
        ':root {\n  --muted: #f5f5f5;\n  --muted-foreground: #a3a3a3; /* ✗ 2.3 to 1 */\n}\n.dark {\n  --muted: oklch(0.27 0 0);\n  --muted-foreground: oklch(0.71 0 0);\n}\n',
    },
  },
  {
    id: 'accessibility/target-size',
    says: 'What a person presses is at least 24 by 24 pixels, or has that much room',
    why: 'A finger, or a hand that shakes, hits the one beside it',
    source: wcag('Target Size (Minimum)', 'target-size-minimum'),
    // One with enough room around it may be smaller, and a class doesn't say how much there is.
    severity: 'warn',
    check: lint({ 'tenets/target-size': 'error' }, { ignoreTests: true }),
    review: { files: ['**/*.tsx'], changes: /<(?:button|Button|a)\b|\b(?:size|h|w)-/ },
    example: {
      'web/Close.tsx': `export const Close = () => <button type="button" className="size-4" aria-label="Close" />; // ✗
export const Large = () => <button type="button" className="size-6" aria-label="Close" />;
export const Roomy = () => <button type="button" className="size-4 after:absolute after:-inset-2" aria-label="Close" />;
`,
    },
  },
  {
    id: 'accessibility/reduced-motion',
    says: 'Motion stops for whoever asked for less of it',
    why: 'It makes some people sick',
    how: 'Put it under `prefers-reduced-motion: no-preference`',
    source: wcag('Animation from Interactions', 'animation-from-interactions'),
    check: requires({
      when: { pattern: /@keyframes\b|\banimate-(?!none\b)[a-z]|['"]framer-motion['"]|['"]motion\/react['"]/, files: ['**/*.css', '**/*.tsx'] },
      needs: { pattern: /prefers-reduced-motion|\bmotion-(?:safe|reduce):|\b(?:use)?[rR]educedMotion\b/ },
      says: 'things move, and nothing here asks for `prefers-reduced-motion`',
    }),
    review: { files: ['**/*.css', '**/*.tsx'], changes: /animat|transition|motion|@keyframes/i },
    example: { 'web/spin.css': '@keyframes spin { /* ✗ */\n  to { rotate: 1turn; }\n}\n' },
  },
  {
    id: 'accessibility/error-identification',
    says: 'An error names the field it is about, and says in words what to do',
    why: 'A red border says nothing to who cannot see it, and little to who can',
    how: 'Tie the message to the field with `aria-describedby`, set `aria-invalid`, and move the focus to the first one',
    source: wcag('Error Identification', 'error-identification'),
    check: lint({ 'tenets/error-identification': 'error' }, { ignoreTests: true }),
    review: { files: ['**/*.tsx'], changes: /invalid|error/i },
    example: {
      'web/Email.tsx': `export const Email = ({ wrong }: { wrong: boolean }) => <input aria-label="Email" aria-invalid={wrong} />; // ✗
export const Told = ({ wrong }: { wrong: boolean }) => <input aria-label="Email" aria-invalid={wrong} aria-describedby="email-error" />;
export const Right = () => <input aria-label="Email" aria-invalid={false} />;
export const Own = ({ wrong }: { wrong: boolean }) => <Input aria-label="Email" aria-invalid={wrong} />;
`,
    },
  },
  {
    id: 'accessibility/status-messages',
    says: 'What changes without a press is also announced',
    why: '"Saved" in a corner is never heard by who only hears the page',
    how: 'Put it in an element with `role="status"`, or `role="alert"` when it cannot wait, that is on the page before the message is',
    source: wcag('Status Messages', 'status-messages'),
    review: { files: ['**/*.tsx'], changes: /toast|saved|saving|loading|status|alert|error|progress/i },
  },
];

export const accessibility = (): Pack => ({
  name: 'accessibility',
  about: 'WCAG 2.2: a page anyone can use, whatever they see, hear or press',
  directory: import.meta.dirname,
  needs: [typescript()],
  tenets: [...checked, ...seen],
});
