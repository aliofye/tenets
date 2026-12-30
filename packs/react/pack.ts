import { lint } from '../../checks';
import type { Pack, Tenet } from '../../engine/types';
import { typescript } from '../typescript/pack';
import { hookTenets } from './hookTenets';

const tenets: Tenet[] = [
  {
    id: 'react/only-export-components',
    says: 'A file that exports a component exports only components',
    why: 'Fast Refresh can then update it as you type, and keep its state',
    how: 'Move a hook, a helper or a constant to a file of its own',
    source: { name: 'eslint-plugin-react-refresh, only-export-components', url: 'https://github.com/ArnaudBarre/eslint-plugin-react-refresh' },
    check: lint({ 'react/only-export-components': ['error', { allowConstantExport: true }] }, { files: ['**/*.tsx', '**/*.jsx'], ignoreTests: true }),
    example: {
      'web/Card.tsx': 'export const Card = () => null;\nexport const WIDTH = 4;\n',
      'web/Mixed.tsx': 'export const Mixed = () => null;\nexport const total = (one: number) => one + 1; // ✗\n',
    },
  },
  ...hookTenets,
  {
    id: 'react/ui-states',
    says: 'Every screen has its loading, empty, error, partial and ideal state',
    why: 'The one you leave out is the one a person meets on a bad day',
    how: 'Write them all, and never let an error look like an empty list',
    source: [
      { name: 'Hurff, The UI Stack', url: 'https://www.scotthurff.com/posts/why-your-user-interface-is-awkward-youre-ignoring-the-ui-stack/' },
      { name: 'Nielsen Norman Group, Empty States', url: 'https://www.nngroup.com/articles/empty-state-interface-design/' },
    ],
  },
];

export const react = (): Pack => ({
  name: 'react',
  about: "React's own rules for components and hooks, wherever they are drawn",
  directory: import.meta.dirname,
  needs: [typescript()],
  detects: { packages: ['react'] },
  tenets,
});
