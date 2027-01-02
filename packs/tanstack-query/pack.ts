import { lint, withoutComments } from '../../checks';
import type { Pack, Repo, Tenet } from '../../engine/types';
import { react } from '../react/pack';

const PRACTICAL = { name: 'Dorfmeister, Practical React Query', url: 'https://tkdodo.eu/blog/practical-react-query' };

/** The client's own setting that every query throws, unless it says `false`. */
const THROWS =
  /\bdefaultOptions\s*:\s*\{(?:[^{}]|\{(?:[^{}]|\{[^{}]*\})*\})*?\bqueries\s*:\s*\{(?:[^{}]|\{(?:[^{}]|\{[^{}]*\})*\})*?\bthrowOnError\s*:\s*(?!false\b|\s)/;

/** Whether a query that fails goes to an error boundary here, which shows it, so the place that uses it need not. */
export const queriesThrow = (repo: Repo): boolean => repo.modules.some((file) => THROWS.test(withoutComments(repo.read(file) ?? '')));

const unlessThrown = (repo: Repo): string[] => (queriesThrow(repo) ? [] : ['**/*.ts', '**/*.tsx', '**/*.js', '**/*.jsx']);

const tenets: Tenet[] = [
  {
    id: 'tanstack-query/query-options',
    says: "A query's key and the function that fetches it are together, in `queryOptions`",
    why: 'Every use of it, also a prefetch or an update of the cache, then has the same key and the same types',
    how: 'Export `ordersOptions = (shop: string) => queryOptions({ queryKey, queryFn })`, and give it to `useQuery` where the data is needed: in a component, or in a custom hook when it does more',
    source: [
      { name: 'TanStack Query, Query Options', url: 'https://tanstack.com/query/latest/docs/framework/react/guides/query-options' },
      { name: 'Dorfmeister, Creating Query Abstractions', url: 'https://tkdodo.eu/blog/creating-query-abstractions' },
    ],
    review: { changes: /\bqueryKey\b|\bqueryFn\b|QueryData\(/ },
  },
  {
    id: 'tanstack-query/server-state-stays-in-the-cache',
    says: 'Server state stays in the query cache, and is never copied into `useState`',
    why: 'The copy misses every update the query gets in the background',
    how: 'Read the query where you need it. Copy it only as the first values of a form',
    source: PRACTICAL,
    review: { changes: /useState|\bset[A-Z]\w*\(/ },
  },
  {
    id: 'tanstack-query/error-handling',
    says: 'A query that failed never reads as an empty one',
    why: '"No orders yet" is a lie when the orders could not be read, and the person acts on it',
    how: "Beside `data ?? []`, read the query's `error` and show it, with a way to try again. A hook that wraps the query hands `error` on. Where an extra may go missing unseen, say why in `// eslint-disable-next-line tenets/query-errors -- <reason>`",
    sign: 'you stop the server, and the page says there is nothing yet',
    source: { name: 'Dorfmeister, React Query Error Handling', url: 'https://tkdodo.eu/blog/react-query-error-handling' },
    check: lint({ 'tenets/query-errors': 'error' }, { files: unlessThrown, ignoreTests: true }),
    review: { changes: /\buse\w*Query\b|throwOnError|\bdata\b.*\?\?/ },
    example: {
      'src/features/orders/useOrders.ts': [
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
      ].join('\n'),
      'src/features/orders/useRecent.ts':
        "import { useOrders } from './useOrderList';\n\nexport const useRecent = () => {\n  const orders = useOrders();\n  return orders.data ?? []; // ✗\n};\n",
    },
  },
];

export const tanstackQuery = (): Pack => ({
  name: 'tanstack-query',
  about: 'Server state with TanStack Query',
  directory: import.meta.dirname,
  needs: [react()],
  detects: { packages: ['@tanstack/react-query'] },
  tenets,
});
