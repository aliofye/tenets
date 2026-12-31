import { imports, lint } from '../../checks';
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
    review: { files: ['{web}', '{mobile}'], changes: /useState|\bset[A-Z]\w*\(/ },
  },
  {
    id: 'tanstack-query/error-handling',
    says: 'A query that failed never reads as an empty one',
    why: '"No orders yet" is a lie when the orders could not be read, and the person acts on it',
    how: "Beside `data ?? []`, read the query's `error` and show it, with a way to try again. A hook that wraps the query hands `error` on. Where an extra may go missing unseen, say why in `// eslint-disable-next-line tenets/query-errors -- <reason>`",
    sign: 'you stop the server, and the page says there is nothing yet',
    source: { name: 'Dorfmeister, React Query Error Handling', url: 'https://tkdodo.eu/blog/react-query-error-handling' },
    check: lint({ 'tenets/query-errors': 'error' }, { ignoreTests: true }),
    example: {
      '{web}/features/orders/useOrders.ts': [
        "import { useQuery } from '@tanstack/react-query';",
        "import { NO_ORDERS, queries } from '../../api/orders';",
        '',
        'export const useOrders = () => {',
        '  const { data = [] } = useQuery(queries.orders()); // ✗',
        '  return data;',
        '};',
        'export const useNames = () => useQuery(queries.names()).data ?? NO_ORDERS; // ✗',
        'export const useCount = () => {',
        '  const orders = useQuery(queries.orders());',
        '  return { count: orders.data?.length ?? 0, loading: orders.isPending }; // ✗',
        '};',
        'export const useLate = () => {',
        '  const { data, isPending } = useQuery(queries.late());',
        '  return { late: data ?? [], isPending }; // ✗',
        '};',
        'export const useShown = () => {',
        '  const { data = [], error } = useQuery(queries.orders());',
        '  return { orders: data, error };',
        '};',
        'export const usePaid = () => {',
        '  const paid = useQuery(queries.paid());',
        '  return { paid: paid.data ?? [], failed: paid.isError };',
        '};',
        'export const useAll = () => {',
        '  const query = useQuery(queries.orders());',
        '  return { query, first: query.data ?? [] };',
        '};',
        'export const useLatest = () => useQuery(queries.latest()).data ?? null;',
        'export const useThrown = () => useQuery({ ...queries.orders(), throwOnError: true }).data ?? [];',
      ].join('\n'),
      '{web}/features/orders/useRecent.ts':
        "import { useOrders } from './useOrderList';\n\nexport const useRecent = () => {\n  const orders = useOrders();\n  return orders.data ?? []; // ✗\n};\n",
    },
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
