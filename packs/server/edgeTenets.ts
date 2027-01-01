import { imports, lines, lint, TESTS } from '../../checks';
import type { Tenet } from '../../engine/types';
import { GATEWAY, PORTS_AND_ADAPTERS, twelveFactor } from '../sources';

/** Where the server meets what is outside it, and where it is put together. */
const EDGES = ['{store}', '{integrations}', '{http}', '{server}/main', '{server}/config', '{server}/env', '{scripts}'];
const ofNode = (names: string[]): string[] => names.flatMap((name) => [name, `node:${name}`]);
/** What of Node's network modules connects. The rest, such as `isIP`, only computes. */
const CONNECTS = [
  'default',
  'request',
  'get',
  'createServer',
  'createSecureServer',
  'connect',
  'createConnection',
  'createSocket',
  'Socket',
  'Server',
  'Agent',
  'lookup',
  'resolve*',
  'promises',
];

/** What keeps the decisions of a server apart from the world around it. */
export const edgeTenets: Tenet[] = [
  {
    id: 'server/ports-and-adapters',
    withPack: 'structure',
    says: 'Only {store}/, {integrations}/ and {http}/ reach files, the network or a database',
    why: 'What the app decides can then be tested with plain values, and where a thing is kept can change without it',
    how: 'Name an operation there for what the app wants (`keptUpload(id)`, not `readFileSync(path)`), and call that. {server}/main, config and env and {scripts}/ may reach out too',
    sign: 'a test of a rule makes a folder first',
    source: [PORTS_AND_ADAPTERS, GATEWAY],
    check: [
      imports({ files: ['{server}'], ignores: [...EDGES, ...TESTS], disallow: [...ofNode(['fs', 'fs/promises']), 'bun:sqlite'], allowTypeImports: true }),
      imports({
        files: ['{server}'],
        ignores: [...EDGES, ...TESTS],
        disallow: ofNode(['http', 'https', 'http2', 'net', 'tls', 'dns', 'dgram']),
        importNames: CONNECTS,
      }),
      imports({
        files: ['{server}'],
        ignores: [...EDGES, ...TESTS],
        disallow: ['bun'],
        importNames: ['file', 'write', 'sql', 'SQL', 'redis', 'RedisClient', 's3', 'S3Client'],
      }),
      lines({ pattern: /\bBun\.(?:file|write|sql|redis|s3|connect|listen)\b/, files: ['{server}'], ignores: [...EDGES, ...TESTS] }),
      lint({ 'tenets/no-direct-network': 'error' }, { files: ['{server}'], ignores: EDGES, ignoreTests: true }),
    ],
    review: { files: ['{server}'], changes: /\bimport\b|\bBun\./ },
    example: {
      '{server}/orders/ordersService.ts': [
        "import { readFileSync } from 'node:fs'; // ✗",
        "import type { Stats } from 'node:fs';",
        "import { join } from 'node:path';",
        "import { keptOrder } from '../store/orders';",
        '',
        "export const rates = () => fetch('https://rates.example/today'); // ✗",
      ].join('\n'),
      '{store}/orders.ts': "import { readFileSync } from 'node:fs';\n",
    },
  },
  {
    id: 'server/injected-clock',
    withPack: 'structure',
    says: 'A service is given the time and chance, and never asks for them inside',
    why: 'It otherwise answers differently each time, and a test has to fake the clock of the whole process',
    how: 'Take it as a parameter with a default, `(order, now = Date.now())`, which costs whoever calls nothing. What needs it more than once takes a `clock: () => number`',
    source: { name: 'Fowler, Clock Wrapper', url: 'https://martinfowler.com/bliki/ClockWrapper.html' },
    check: lint({ 'tenets/injected-clock': 'error' }, { files: ['{server}'], ignores: EDGES, ignoreTests: true }),
    review: { files: ['{server}'], changes: /\bnow\b|\btime|\brandom|Date\b/i },
    example: {
      '{server}/orders/late.ts': `type Order = { due: number };

export const isLate = (order: Order): boolean => order.due < Date.now(); // ✗
export const wasLate = (order: Order, now = Date.now()): boolean => order.due < now;
`,
      '{store}/orders.ts': 'export const stamp = (): number => Date.now();\n',
    },
  },
  {
    id: 'server/stateless-processes',
    withPack: 'structure',
    says: 'No module of the server keeps state in a variable, apart from {store}/ and {integrations}/',
    why: 'Every request and every test shares it, a second server has another, and a restart forgets it',
    how: 'Keep it in {store}/. What may be forgotten, such as a cache, belongs to a function that makes it (`ordersService()`), or to the integration it spares',
    source: twelveFactor('Processes', 'processes'),
    check: lint({ 'tenets/no-module-state': 'error' }, { files: ['{server}'], ignores: ['{store}', '{integrations}'], ignoreTests: true }),
    review: { files: ['{server}'], changes: /\bnew (?:Map|Set)\b|\bcache\b/i },
    example: {
      '{server}/orders/seen.ts': `const seen = new Set<string>();
const KNOWN = new Set(['a', 'b']);

export const isNew = (id: string): boolean => {
  if (seen.has(id) || KNOWN.has(id)) return false;
  seen.add(id); // ✗
  return true;
};
`,
      '{store}/lock.ts': 'const held = new Set<string>();\nexport const hold = (id: string): void => {\n  held.add(id);\n};\n',
    },
  },
];
