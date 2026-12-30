import { lint } from '../../checks';
import type { Pack, Tenet } from '../../engine/types';
import { appFolders, appTenets } from '../react/appPack';
import { react } from '../react/pack';

const tenets: Tenet[] = [
  ...appTenets('react-web', 'web'),
  {
    id: 'react-web/accessibility',
    says: 'Everything works from the keyboard, and everything a person can press has a name',
    why: 'Some people have no mouse, and some hear the page instead of seeing it',
    how: 'Use the native element (`button`, `a`, `h2`) before an ARIA role. The linter sees only the markup, so also go through the page with the keyboard',
    source: [
      { name: 'WCAG 2.2, Keyboard', url: 'https://www.w3.org/WAI/WCAG22/Understanding/keyboard.html' },
      { name: 'W3C, First Rule of ARIA Use', url: 'https://www.w3.org/TR/using-aria/#rule1' },
    ],
    check: lint({
      'jsx-a11y/alt-text': 'error',
      'jsx-a11y/click-events-have-key-events': 'error',
      'jsx-a11y/no-static-element-interactions': 'error',
      'jsx-a11y/anchor-has-content': 'error',
      'jsx-a11y/aria-role': 'error',
    }),
    example: {
      'web/Access.tsx': `declare const open: () => void;

export const Picture = () => <img src="/logo.png" />; // ✗ says nothing to who can't see it
export const Press = () => <div onClick={open}>Open</div>; // ✗ no key opens it
export const Nameless = () => <a href="/orders" />; // ✗
export const Role = () => <p role="buton">Open</p>; // ✗ no such role
`,
    },
  },
];

export const reactWeb = (): Pack => ({
  name: 'react-web',
  about: 'A React app for the browser, served and built by Bun',
  directory: import.meta.dirname,
  needs: [react()],
  folders: appFolders('web'),
  tenets,
});
