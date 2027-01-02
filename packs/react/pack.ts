import { lint } from '../../checks';
import type { Pack, Tenet } from '../../engine/types';
import { typescript } from '../typescript/pack';
import { elementTenets } from './elementTenets';
import { hookTenets } from './hookTenets';

/** What a framework reads from a route's own file, beside its component: React Router's route module, and the pages of Next.js, Expo Router and TanStack Router. */
const ROUTE_EXPORTS = [
  'loader',
  'clientLoader',
  'action',
  'clientAction',
  'middleware',
  'clientMiddleware',
  'headers',
  'handle',
  'links',
  'meta',
  'shouldRevalidate',
  'metadata',
  'generateMetadata',
  'viewport',
  'generateViewport',
  'generateStaticParams',
  'revalidate',
  'dynamic',
  'dynamicParams',
  'runtime',
  'preferredRegion',
  'maxDuration',
  'fetchCache',
  'generateImageMetadata',
  'generateSitemaps',
  'size',
  'alt',
  'contentType',
  'unstable_settings',
  'Route',
];

const tenets: Tenet[] = [
  {
    id: 'react/only-export-components',
    says: 'A file that exports a component exports only components',
    why: 'Fast Refresh can then update it as you type, and keep its state',
    how: 'Move a hook, a helper or a constant to a file of its own',
    source: { name: 'eslint-plugin-react-refresh, only-export-components', url: 'https://github.com/ArnaudBarre/eslint-plugin-react-refresh' },
    check: lint(
      { 'react/only-export-components': ['error', { allowConstantExport: true, allowExportNames: ROUTE_EXPORTS }] },
      { files: ['**/*.tsx', '**/*.jsx'], ignoreTests: true },
    ),
    example: {
      'web/Card.tsx': 'export const Card = () => null;\nexport const WIDTH = 4;\n',
      'web/OrderRoute.tsx': 'export const loader = () => fetch("/api/orders");\nexport const OrderRoute = () => null;\n',
      'web/Icon.tsx': 'export const size = { width: 32, height: 32 };\nexport const Icon = () => null;\n',
      'web/Mixed.tsx': 'export const Mixed = () => null;\nexport const total = (one: number) => one + 1; // ✗\n',
    },
  },
  ...hookTenets,
  ...elementTenets,
  {
    id: 'react/ui-states',
    says: 'Every screen has its loading, empty, error, partial and ideal state',
    why: 'The one you leave out is the one a person meets on a bad day',
    how: 'Write them all, and never let an error look like an empty list',
    source: [
      { name: 'Hurff, The UI Stack', url: 'https://www.scotthurff.com/posts/why-your-user-interface-is-awkward-youre-ignoring-the-ui-stack/' },
      { name: 'Nielsen Norman Group, Empty States', url: 'https://www.nngroup.com/articles/empty-state-interface-design/' },
    ],
    review: { files: ['**/*.tsx'], changes: /\buse[A-Z]\w*\(|isPending|isLoading|error/ },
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
