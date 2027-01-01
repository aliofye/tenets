import { imports, lines, lint, serverFiles } from '../../checks';
import type { Pack, Tenet } from '../../engine/types';
import { ANTI_CORRUPTION, FEATURES, GATEWAY, LAYERS, PORTS_AND_ADAPTERS, PUBLISHED_INTERFACE, typescriptEslint } from '../sources';
import { typescript } from '../typescript/pack';
import { edgeTenets } from './edgeTenets';
import { operationTenets } from './operationTenets';

/** The code people run, and not what builds it. */
const APP = ['{server}', '{web}', '{mobile}', '{shared}'];

const tenets: Tenet[] = [
  {
    id: 'server/no-client-imports',
    withPack: 'structure',
    says: 'The server imports none of the apps that call it',
    why: 'It outlives any one of them',
    how: 'Put what both sides need in {shared}/, or in {contracts}/. Only its entry may import {web}/index.html, to serve the page',
    source: FEATURES,
    check: imports({ files: ['{server}'], disallow: ['{web}', '{mobile}'], allow: ['{web}/index.html'] }),
    example: {
      '{server}/orders/list.ts': "import { price } from '../../web/lib/price'; // ✗\nimport { limits } from '../../shared/limits';\n",
      '{server}/main.ts': "import page from '../web/index.html';\n",
    },
  },
  {
    id: 'server/layered-architecture',
    withPack: 'structure',
    says: 'The store and the integrations return plain data, and import no service',
    why: 'Imports go one way, from the services down, so a service can change without what it stands on',
    how: 'Return the data to the service that calls',
    source: [LAYERS, PORTS_AND_ADAPTERS],
    check: imports({ files: ['{store}', '{integrations}'], disallow: ['{server}/**/*Service'] }),
    example: {
      '{store}/db.ts': "import { ordersService } from '../orders/ordersService'; // ✗\n",
      '{server}/orders/ordersService.ts': "import { db } from '../store/db';\n",
    },
  },
  {
    id: 'server/anti-corruption-layer',
    withPack: 'structure',
    says: 'An integration translates one outside system, and imports nothing of what the app does with it',
    why: "The other system's model then never leaks into the app, and either can change without the other",
    how: 'Take what it needs as an argument',
    source: ANTI_CORRUPTION,
    check: imports({ files: ['{integrations}'], disallow: ['{server}'], allow: ['{integrations}', '{contracts}', '{util}'] }),
    example: { '{integrations}/mail/send.ts': "import { orders } from '../../orders/list'; // ✗\nimport { key } from './key';\n" },
  },
  {
    id: 'server/published-interface',
    withPack: 'structure',
    says: 'A contract imports neither side',
    why: 'Both sides build on it, so one that depends on a side ties the other to it',
    how: 'Keep it to types, and import only other contracts',
    source: PUBLISHED_INTERFACE,
    check: imports({ files: ['{contracts}'], disallow: ['{server}', '{web}', '{mobile}'], allow: ['{contracts}'] }),
    example: { '{contracts}/orders.ts': "import type { Row } from '../store/db'; // ✗\nimport type { Money } from './money';\n" },
  },
  {
    id: 'server/child-process-gateway',
    withPack: 'structure',
    says: 'Only {integrations}/ runs other programs',
    why: 'Another program is an outside system, with its own failures and versions',
    how: 'Give each a folder there, with functions named for what the app wants',
    source: GATEWAY,
    check: [
      imports({ disallow: ['node:child_process', 'child_process'], files: APP, ignores: ['{integrations}'] }),
      imports({ disallow: ['bun'], importNames: ['$', 'spawn', 'spawnSync'], files: APP, ignores: ['{integrations}'] }),
      lines({ pattern: /\bBun\.(?:spawn(?:Sync)?|\$)/, files: APP, ignores: ['{integrations}'] }),
    ],
    example: {
      '{server}/orders/print.ts':
        "import { spawn } from 'node:child_process'; // ✗\nimport { $ } from 'bun'; // ✗\n\nBun.spawn(['lp']); // ✗\nBun.serve({});\n",
      '{integrations}/printer/print.ts': "import { spawn } from 'node:child_process';\n",
    },
  },
  {
    id: 'server/no-unhandled-rejections',
    says: 'Work nobody waits on still has its failure caught and logged',
    why: 'An unhandled rejection stops the whole server, and `void` hides one from the linter',
    how: 'Hand it to `inBackground` (`bunx tenets copy background`)',
    source: [{ name: 'Node.js, --unhandled-rejections', url: 'https://nodejs.org/api/cli.html' }, typescriptEslint('no-floating-promises')],
    check: lint({ 'no-void': 'error' }, { files: serverFiles, ignoreTests: true }),
    example: {
      'src/jobs.server.ts':
        'declare const save: () => Promise<void>;\n\nexport const startsAndForgets = () => {\n  void save(); // ✗ its failure would stop the server\n};\n',
    },
  },
];

export const server = (): Pack => ({
  name: 'server',
  about: 'A program that answers requests: how it starts, stops, and lives with what fails',
  directory: import.meta.dirname,
  needs: [typescript()],
  tenets: [...tenets, ...edgeTenets, ...operationTenets],
});
