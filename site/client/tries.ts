/** Something to break: a tenet, the file it is tried on, and that file broken and fixed. */
export interface Try {
  tab: string;
  tenet: string;
  file: string;
  wrong: string;
  right: string;
}

export const TRIES: Try[] = [
  {
    tab: 'Reach across features',
    tenet: 'react-web/unidirectional-imports',
    file: 'web/components/Price.tsx',
    wrong: "import { cart } from '../features/cart/cart';\nimport { cents } from '../lib/cents';\n\nexport const Price = () => <b>{cents(cart.total)}</b>;\n",
    right: "import { cents } from '../lib/cents';\n\nexport const Price = ({ total }: { total: number }) => (\n  <b>{cents(total)}</b>\n);\n",
  },
  {
    tab: 'Swallow an error',
    tenet: 'architecture/no-swallowed-errors',
    file: 'server/orders/ordersService.ts',
    wrong: 'export const orders = async () => {\n  try {\n    return await store.orders();\n  } catch {\n    return [];\n  }\n};\n',
    right:
      "export const orders = async () => {\n  try {\n    return await store.orders();\n  } catch (cause) {\n    throw new Error('Could not read the orders', { cause });\n  }\n};\n",
  },
  {
    tab: 'Leak HTTP inward',
    tenet: 'hono/http-is-an-adapter',
    file: 'server/orders/refund.ts',
    wrong:
      "import { HTTPException } from 'hono/http-exception';\n\nexport const refund = (order: Order) => {\n  if (order.isRefunded) throw new HTTPException(409);\n};\n",
    right:
      "import { DomainError } from '../util/domainError';\n\nexport const refund = (order: Order) => {\n  if (order.isRefunded) throw new DomainError('failed_precondition', 'Refunded already');\n};\n",
  },
  {
    tab: 'Mumble a commit',
    tenet: 'git/conventional-commits',
    file: 'COMMIT_MSG',
    wrong: 'fixed some stuff\n',
    right: 'fix(cart): count the discount once in the total\n',
  },
];
