import { lines, pure, swallowedErrors } from '../../checks';
import type { Pack, Tenet } from '../../engine/types';
import { ANTI_CORRUPTION, GATEWAY, LAYERS, PORTS_AND_ADAPTERS } from '../sources';
import { unparsedJson } from './calls';
import { designTenets } from './designTenets';

/** Where the parts of an app are, by name. A project that keeps one elsewhere says so under `folders`, and every pack follows. */
const folders = {
  server: 'server',
  web: 'web',
  mobile: 'mobile',
  desktop: 'desktop',
  shared: 'shared',
  scripts: 'scripts',
  http: '{server}/http',
  store: '{server}/store',
  integrations: '{server}/integrations',
  contracts: '{server}/contracts',
  util: '{server}/util',
  // Modules that only compute, and folders of long texts: a project names its own.
  pure: false,
  prompts: false,
} as const;

const layerTenets: Tenet[] = [
  {
    id: 'architecture/layered-architecture',
    says: 'Imports go one way, from presentation to domain logic to data',
    why: 'What the app decides never imports how it is reached (HTTP, a screen, a command), and what stores data or calls a vendor never imports what the app decides. A rule can then be tested without a server or a browser, and each layer can change without the ones beneath it',
    how: 'Entry points call services, services call the store and the gateways, and data comes back plain. When something below needs to reach up, pass it in',
    sign: 'a test of a rule needs a server or a browser',
    source: [LAYERS, PORTS_AND_ADAPTERS],
    review: { changes: /\bimport\b/ },
  },
  {
    id: 'architecture/gateway',
    says: 'Every outside system is behind a gateway',
    why: "A vendor or another program changes, fails or is replaced on its own schedule. When one folder knows it, and the rest asks that folder in the app's own words, that is one folder's problem",
    how: "Name the operation for what the app wants (`openChange`, not `ghPrCreate`), return the app's types, and hold it with the `imports` check: disallow the vendor, and ignore the folder that may use it",
    sign: "the vendor's name or types turn up in a service or on a screen",
    source: [GATEWAY, ANTI_CORRUPTION],
    review: { changes: /\bfrom ['"][^.]|\bfetch\(|\bspawn|\bexec/ },
  },
  {
    id: 'architecture/functional-core-imperative-shell',
    says: 'Functional core, imperative shell',
    why: 'What only computes gives the same answer every time, so it is tested with plain values, without a fake',
    how: 'A service reads, hands the data to pure functions, and writes what comes back. The time, chance and settings are inputs too, so pass them in. Name the pure modules under `pure` in `folders`, and the check holds them to it',
    sign: 'a test has to fake the clock or a file to check a sum',
    source: [
      { name: 'Bernhardt, Boundaries', url: 'https://www.destroyallsoftware.com/talks/boundaries' },
      { name: 'Google Testing Blog', url: 'https://testing.googleblog.com/2025/10/simplify-your-code-functional-core.html' },
    ],
    check: pure({ files: ['{pure}'], disallow: ['{store}', '{integrations}'] }),
    example: {
      'server/orders/build/total.ts': [
        "import { join } from 'node:path';",
        "import { readFileSync } from 'node:fs'; // ✗",
        "import { db } from '../../store/db'; // ✗",
        '',
        'export const made = Date.now(); // ✗',
        'export const day = (given: string) => new Date(given);',
      ].join('\n'),
      'server/orders/ordersService.ts': 'export const made = Date.now();\n',
    },
  },
  {
    id: 'architecture/parse-dont-validate',
    says: "Parse, don't validate",
    why: "Parsed once where it comes in, a wrong value can't get further, and the type says so. A check repeated inside says nobody knows what is true",
    how: "Turn a request, a file or a model's answer into a typed value, or an error, at the boundary, with a schema. Make illegal states unrepresentable: a union of the real cases, not five optional fields",
    sign: 'the same `if (!value)` appears three calls deep',
    source: { name: "King, Parse, don't validate", url: 'https://lexi-lambda.github.io/blog/2019/11/05/parse-don-t-validate/' },
    check: lines({ pattern: unparsedJson }),
    review: { changes: /JSON\.parse|\.json\(|\bas [A-Z]|\?:|process\.env/ },
    example: {
      'server/orders.ts': `type Order = { id: string };
declare const parsed: (value: unknown) => Order;

export const read = (text: string) => JSON.parse(text) as Order; // ✗
export const load = async (answer: Response) => (await answer.json()) as Order; // ✗
export const fine = (text: string) => parsed(JSON.parse(text) as unknown);
`,
    },
  },
  {
    id: 'architecture/no-swallowed-errors',
    says: 'No error is swallowed',
    why: 'One nobody hears of is found by a customer, weeks later, with no trace of the cause',
    how: 'Show it to the person, in words that say what to do; throw or return it to a caller that handles it, with its `cause`; log what failed and why when nobody is waiting; or drop it on purpose, under a `// Dropped: <reason>` line',
    sign: 'a `catch` returns an empty list, and "none" and "couldn\'t look" read the same',
    source: [
      { name: 'CWE-390, Error Condition Without Action', url: 'https://cwe.mitre.org/data/definitions/390.html' },
      { name: 'Google TypeScript Style Guide, Empty catch blocks', url: 'https://google.github.io/styleguide/tsguide.html#empty-catch-blocks' },
    ],
    check: swallowedErrors(),
    example: {
      'server/orders.ts': [
        'export const list = () => load().catch(() => []); // ✗',
        '',
        'export const save = async () => {',
        '  try {',
        '    await store();',
        '  } catch {} // ✗',
        '};',
        '',
        '// Dropped: the page works without it, and asks again next time.',
        'export const hint = () => load().catch(() => undefined);',
        "export const loud = () => load().catch((error) => report('orders', error));",
      ].join('\n'),
    },
  },
];

export const architecture = (): Pack => ({
  name: 'architecture',
  about: 'The principles a codebase is split by, for people and agents (always included)',
  directory: import.meta.dirname,
  folders,
  tenets: [...layerTenets, ...designTenets],
});
