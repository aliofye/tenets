import { imports } from '../../checks';
import type { Pack, Tenet } from '../../engine/types';
import { react } from '../react/pack';

const PRACTICAL = { name: 'Dorfmeister, Practical React Query', url: 'https://tkdodo.eu/blog/practical-react-query' };
const COMPONENTS = ['{web}/**/*.tsx', '{mobile}/**/*.tsx'];

const tenets: Tenet[] = [
  {
    id: 'tanstack-query/custom-hooks',
    says: 'A query is in a custom hook, never in a component',
    why: 'The fetching stays out of what is drawn, and every use of one query key is in one place',
    how: 'Put it in a `use<Name>.ts` hook, which the component calls',
    source: PRACTICAL,
    check: [
      imports({ files: COMPONENTS, disallow: ['{webApi}', '{mobileApi}'], allowTypeImports: true }),
      imports({ files: COMPONENTS, disallow: ['@tanstack/react-query'], importNames: ['use*'] }), // A provider or a client is for the app to set up.
    ],
    example: {
      '{web}/features/orders/Orders.tsx': [
        "import type { Order } from '../../api/orders';",
        "import { useQuery } from '@tanstack/react-query'; // ✗",
        "import { client } from '../../api/client'; // ✗",
      ].join('\n'),
      '{web}/features/orders/useOrders.ts': "import { useQuery } from '@tanstack/react-query';\nimport { client } from '../../api/client';\n",
      '{web}/app/App.tsx': "import { QueryClientProvider } from '@tanstack/react-query';\n",
    },
  },
  {
    id: 'tanstack-query/server-state-stays-in-the-cache',
    says: 'Server state stays in the query cache, and is never copied into `useState`',
    why: 'The copy misses every update the query gets in the background',
    how: 'Read the query where you need it. Copy it only as the first values of a form',
    source: PRACTICAL,
  },
];

export const tanstackQuery = (): Pack => ({
  name: 'tanstack-query',
  about: 'Server state with TanStack Query',
  directory: import.meta.dirname,
  needs: [react()],
  folders: { webApi: '{web}/api', mobileApi: '{mobile}/api' },
  detects: { packages: ['@tanstack/react-query'] },
  tenets,
});
