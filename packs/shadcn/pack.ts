import { imports } from '../../checks';
import type { Pack, Tenet } from '../../engine/types';
import { react } from '../react/pack';

/** The folder shadcn writes its components into, by its settings file: `@/components/ui` there is `components/ui`, under whatever folder `@` stands for. */
const componentsFolder = (settings: string): string =>
  (/"ui"\s*:\s*"(?<folder>[^"]+)"/.exec(settings)?.groups?.folder ?? '@/components/ui').replace(/^(?:[@~][^/]*\/|#\/?)/, '');

/** What Radix has that shadcn has too. */
const COMPONENTS =
  'Accordion AlertDialog AspectRatio Avatar Checkbox Collapsible ContextMenu Dialog DropdownMenu HoverCard Label Menubar NavigationMenu Popover Progress RadioGroup ScrollArea Select Separator Slider Switch Tabs Toast Toggle ToggleGroup Tooltip'.split(
    ' ',
  );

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
    check: [
      imports({
        disallow: ['@radix-ui/*', '@base-ui/react'],
        allow: [
          ...['icons', 'slot', 'visually-hidden', 'direction'].map((name) => `@radix-ui/react-${name}`),
          ...['use-render', 'merge-props'].map((name) => `@base-ui/react/${name}`),
        ],
        allowTypeImports: true,
        ignores: ['**/components/ui'],
      }),
      // Its one package has the small helpers too, such as `Slot`.
      imports({ disallow: ['radix-ui'], importNames: COMPONENTS, allowTypeImports: true, ignores: ['**/components/ui'] }),
    ],
    review: { files: ['**/*.tsx'], changes: /<(?:select|dialog|input|button|table|textarea|details)\b|role=/ },
    example: {
      'web/Menu.tsx': "import * as Menu from '@radix-ui/react-dropdown-menu'; // ✗\nimport { Button } from './components/ui/button';\n",
      'web/Dialog.tsx': "import { Dialog } from 'radix-ui'; // ✗\nimport { AspectRatio } from 'radix-ui'; // ✗\n",
      'web/Link.tsx': "import { Slot } from 'radix-ui';\nimport { useRender } from '@base-ui/react/use-render';\n",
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
