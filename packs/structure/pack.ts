import { imports, pure, sharedBy } from '../../checks';
import type { Pack, Tenet } from '../../engine/types';
import { COLOCATION, FEATURES } from '../sources';

/** Where the parts of an app are, by name. A project that keeps one elsewhere says so under `folders`, and every pack follows. */
const folders = {
  server: 'server',
  web: 'web',
  mobile: 'mobile',
  shared: 'shared',
  scripts: 'scripts',
  http: '{server}/http',
  store: '{server}/store',
  integrations: '{server}/integrations',
  contracts: '{server}/contracts',
  util: '{server}/util',
  // Modules that only compute: a project names its own.
  pure: false,
} as const;

const tenets: Tenet[] = [
  {
    id: 'structure/functional-core',
    says: 'The modules named under `pure` in `folders` only compute',
    why: 'What only computes gives the same answer every time, so it is tested with plain values, without a fake',
    how: 'Pass in the time, chance, settings and data, and leave reading and writing to the service that calls it',
    source: { name: 'Bernhardt, Boundaries', url: 'https://www.destroyallsoftware.com/talks/boundaries' },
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
    id: 'structure/shared-code-is-shared',
    says: 'What is in {shared}/ is used by two parts of the app or more',
    why: 'What one part uses is found, changed and deleted with that part',
    how: 'Move it to the part that uses it, until a second one really does',
    source: COLOCATION,
    check: sharedBy({ folder: '{shared}', parts: ['{server}', '{web}', '{mobile}'] }),
    example: {
      '{shared}/limits.ts': 'export const limit = 1;\n',
      '{shared}/colors.ts': "export const red = 'red'; // ✗ only the web uses it\n",
      '{web}/one.ts': "import { limit } from '../shared/limits';\nimport { red } from '../shared/colors';\n",
      '{server}/one.ts': "import { limit } from '../shared/limits';\n",
    },
  },
  {
    id: 'structure/shared-code-imports-no-app',
    says: '{shared}/ imports none of the apps that use it',
    why: 'Code flows one way, from shared to the app. Every side runs it, so it can depend on none of them',
    how: 'Pass in what it needs, or move it to the side it belongs to',
    source: FEATURES,
    // A project without that folder shares nothing, so there is nothing to ask it about.
    check: { finds: imports({ files: ['{shared}'], disallow: ['{server}', '{web}', '{mobile}'] }).finds },
    example: { '{shared}/limits.ts': "import { env } from '../server/env'; // ✗\nimport { units } from './units';\n" },
  },
];

/** The layout Tenets starts a project with. Nothing else asks where code is, so a project with a layout of its own goes without, or says where its parts are. */
export const structure = (): Pack => ({
  name: 'structure',
  about: 'Where each part of an app goes, and which may import which (in every project `new` makes)',
  directory: import.meta.dirname,
  folders,
  tenets,
});
