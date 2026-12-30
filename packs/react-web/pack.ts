import { lint } from '../../checks';
import type { Pack, Tenet } from '../../engine/types';
import { appFolders, appTenets } from '../react/appPack';
import { react } from '../react/pack';

const tenets: Tenet[] = [
  ...appTenets('react-web', 'web'),
  {
    id: 'react-web/everyone-can-use-it',
    says: 'Everything works from the keyboard, and everything a person can press says what it does',
    why: 'Some people have no mouse, and some hear the page instead of seeing it',
    how: 'Use the real element (`button`, `a`, `h2`) before a role',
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
  about: 'A React app for the browser, built with Vite',
  directory: import.meta.dirname,
  needs: [react()],
  folders: appFolders('web'),
  tenets,
});
