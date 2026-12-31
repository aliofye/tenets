import { imports } from '../../checks';
import type { Pack, Tenet } from '../../engine/types';
import { react } from '../react/pack';

/** The folder shadcn writes its components into, by its settings file: `@/components/ui` there is `components/ui`, under whatever folder `@` stands for. */
const componentsFolder = (settings: string): string => (/"ui"\s*:\s*"([^"]+)"/.exec(settings)?.[1] ?? '@/components/ui').replace(/^[@~#][^/]*\//, '');

const tenets: Tenet[] = [
  {
    id: 'shadcn/open-code',
    says: "shadcn's components are your code: change them where they are",
    why: 'There is no library to work around, so no style to override and nothing to wrap',
    how: "Edit the file in the folder `components.json` names. No tenet looks at it, so it keeps shadcn's own style, and `bunx shadcn add <component> --diff` shows what changed upstream",
    source: { name: 'shadcn/ui, Introduction: Open Code', url: 'https://ui.shadcn.com/docs' },
    review: { files: ['**/*.tsx'], changes: /components\/ui\// },
  },
  {
    id: 'shadcn/look-there-first',
    says: 'Use what shadcn has before writing a component',
    why: 'It works from the keyboard and looks like the rest already',
    how: "Look in the app's components first, then in shadcn's registry",
    opinionated: true,
    check: imports({
      disallow: ['@radix-ui/*', 'radix-ui', '@base-ui/react'],
      allow: ['@radix-ui/react-icons', '@radix-ui/react-slot', '@radix-ui/react-visually-hidden', '@radix-ui/react-direction'],
      allowTypeImports: true,
      ignores: ['**/components/ui'],
    }),
    review: { files: ['**/*.tsx'], changes: /<(?:select|dialog|input|button|table|textarea|details)\b|role=/ },
    example: {
      'web/Menu.tsx': "import * as Menu from '@radix-ui/react-dropdown-menu'; // ✗\nimport { Button } from './components/ui/button';\n",
    },
  },
];

export const shadcn = (): Pack => ({
  name: 'shadcn',
  about: 'Components from shadcn/ui, which are yours to change',
  directory: import.meta.dirname,
  needs: [react()],
  ignores: (read) => {
    const settings = read('components.json');
    return settings === null ? [] : [`**/${componentsFolder(settings)}`];
  },
  tenets,
});
