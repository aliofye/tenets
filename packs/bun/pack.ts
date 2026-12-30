import { imports, lint } from '../../checks';
import type { Pack, Tenet } from '../../engine/types';
import { typescript } from '../typescript/pack';

const tenets: Tenet[] = [
  {
    id: 'bun/server-knows-no-app',
    says: 'The server knows none of the apps that call it',
    why: 'It outlives any one of them',
    how: 'Put what both sides need in {shared}/, or in {contracts}/',
    check: imports({ files: ['{server}'], disallow: ['{web}', '{mobile}'] }),
    example: { '{server}/orders/list.ts': "import { price } from '../../web/lib/price'; // ✗\nimport { limits } from '../../shared/limits';\n" },
  },
  {
    id: 'bun/details-know-no-service',
    says: 'The store and the integrations return plain data, and know no service',
    why: 'Details depend on decisions, never the other way around',
    how: 'Return the data to the service that calls',
    check: imports({ files: ['{store}', '{integrations}'], disallow: ['{server}/**/*Service'] }),
    example: {
      '{store}/db.ts': "import { ordersService } from '../orders/ordersService'; // ✗\n",
      '{server}/orders/ordersService.ts': "import { db } from '../store/db';\n",
    },
  },
  {
    id: 'bun/an-integration-knows-one-system',
    says: 'An integration speaks to one outside system, and knows nothing of what the app does with it',
    why: 'It can then change, or be used for something else, without the app',
    how: 'Take what it needs as an argument',
    check: imports({ files: ['{integrations}'], disallow: ['{server}'], allow: ['{integrations}', '{contracts}', '{util}'] }),
    example: { '{integrations}/mail/send.ts': "import { orders } from '../../orders/list'; // ✗\nimport { key } from './key';\n" },
  },
  {
    id: 'bun/contracts-stand-alone',
    says: 'A contract depends on neither side',
    why: 'Both sides build on it, so one that depends on a side ties the other to it',
    how: 'Keep it to types, and import only other contracts',
    check: imports({ files: ['{contracts}'], disallow: ['{server}', '{web}', '{mobile}'], allow: ['{contracts}'] }),
    example: { '{contracts}/orders.ts': "import type { Row } from '../store/db'; // ✗\nimport type { Money } from './money';\n" },
  },
  {
    id: 'bun/programs-run-behind-integrations',
    says: 'Only {integrations}/ runs other programs',
    why: 'Another program is an outside system, with its own failures and versions',
    how: 'Give each a folder there, with functions named for what the app wants',
    check: imports({ disallow: ['node:child_process'], ignores: ['{integrations}', '{scripts}', '{desktop}', '*.config.ts'] }),
    example: {
      '{server}/orders/print.ts': "import { spawn } from 'node:child_process'; // ✗\n",
      '{integrations}/printer/print.ts': "import { spawn } from 'node:child_process';\n",
    },
  },
  {
    id: 'bun/no-forgotten-work',
    says: 'Work nobody waits on still has its failure caught and logged',
    why: 'One that escapes stops the whole server, and `void` hides it',
    how: 'Hand it to `inBackground` (`bunx tenets copy background`). Long work that a page waits on is a job, with an owner, a way to stop it and cleanup in a `finally`',
    check: lint({ 'no-void': 'error' }, { files: ['{server}'], ignoreTests: true }),
    example: {
      '{server}/jobs.ts':
        'declare const save: () => Promise<void>;\n\nexport const startsAndForgets = () => {\n  void save(); // ✗ its failure would stop the server\n};\n',
    },
  },
  {
    id: 'bun/two-at-once-take-turns',
    says: 'Two at once on the same thing take turns',
    why: 'The second would undo the first',
    how: "Use `serialQueue` or `coalescing` (`bunx tenets copy serial`), when one step in the database can't do it",
  },
];

export const bun = (): Pack => ({
  name: 'bun',
  about: 'A server on Bun',
  directory: import.meta.dirname,
  needs: [typescript()],
  tenets,
});
