import { type Import, imports, importsIn, lint } from '../../checks';
import { fileIn } from '../../engine/paths';
import type { Check, Pack, Tenet } from '../../engine/types';
import { bun } from '../bun/pack';

/** The folders whose services these imports reach: `runs` for `server/runs/runsService`. */
const areasOf = (found: Import[], server: string): string[] => {
  const services = found.map(({ target }) => target).filter((target) => target.startsWith(`${server}/`) && target.endsWith('Service'));
  return [...new Set(services.map((target) => target.slice(server.length + 1).replace(/\/[^/]*$/, '')))];
};

/** A route that calls two areas is deciding how they work together, which is a service's work. */
const oneArea: Check = {
  finds: (repo) => {
    const isRoute = fileIn(repo.where(['{routes}']));
    return repo.modules.filter(isRoute).flatMap((file) => {
      const areas = repo.where(['{server}']).flatMap((server) => areasOf(importsIn(repo, file), server));
      return areas.length > 1 ? [{ file, says: `calls ${areas.join(' and ')}` }] : [];
    });
  },
};

const tenets: Tenet[] = [
  {
    id: 'hono/routes-only-translate',
    says: 'A route only translates HTTP',
    why: 'Then a job, a test or a command can ask for the same work without pretending to be a browser',
    how: "Check the request, call one method of one area's service, and answer, in at most 8 statements. Move the rest to that service",
    check: [
      imports({ files: ['{routes}'], allow: ['{http}', '{contracts}', '{shared}', '{util}/refusal', '{server}/**/*Service', 'hono', '@hono/*', 'zod'] }),
      lint({ 'max-statements': ['error', 8] }, { files: ['{routes}'], ignoreTests: true }),
    ],
    example: {
      '{routes}/orders.ts': [
        "import { ordersService } from '../../orders/ordersService';",
        "import { db } from '../../store/db'; // ✗ the service reads it",
        '',
        'declare const step: (value: number) => void;',
        'export const uses = [ordersService, db];',
        'export const decides = () => { // ✗ more than HTTP',
        ...[1, 2, 3, 4, 5, 6, 7, 8, 9].map((count) => `  step(${count});`),
        '};',
      ].join('\n'),
    },
  },
  {
    id: 'hono/one-area-for-each-route',
    says: 'A route calls the services of one area',
    why: 'How two areas work together is a decision, and a route is no place for one',
    how: 'Give it to one service. A route that needs two areas has found a missing one',
    check: oneArea,
    example: {
      '{routes}/orders.ts':
        "// ✗ on line 1, since the whole file calls both\nimport { orders } from '../../orders/ordersService';\nimport { mail } from '../../mail/mailService';\n",
      '{routes}/runs.ts': "import { runs } from '../../runs/runsService';\nimport { files } from '../../runs/runFilesService';\n",
    },
  },
  {
    id: 'hono/nothing-beneath-knows-http',
    says: 'Beneath {http}/, nothing knows of HTTP',
    why: 'The way requests come in may change without what they ask for, and HTTP is only one way in',
    how: 'To turn a request down, throw a `Refusal` (`bunx tenets copy refusal`) with its reason and status, and let {http}/ make an answer of it. Anything else thrown is a fault: logged, and answered 500 without its details. Hono itself stays in {http}/, and its typed client in the apps that call it',
    check: [
      imports({ files: ['{server}'], ignores: ['{http}', '{serverStart}'], disallow: ['{http}'] }),
      imports({ disallow: ['hono'], ignores: ['{http}', '{serverStart}', '{web}/api', '{mobile}/api'] }),
    ],
    example: {
      '{server}/orders/ordersService.ts': "import { answer } from '../http/answers'; // ✗\nimport { HTTPException } from 'hono/http-exception'; // ✗\n",
      '{server}/main.ts': "import { app } from './http/app';\n",
      '{web}/api/client.ts': "import { hc } from 'hono/client';\n",
    },
  },
  {
    id: 'hono/errors-have-one-shape',
    says: 'Errors have one shape',
    why: 'Then the apps read them in one place',
    how: 'Build it in one place, with `onError`',
  },
  {
    id: 'hono/chain-the-routes-of-an-area',
    says: 'The routes of an area are one chained expression',
    why: 'Its type then holds them all, and the apps get a typed client from it with `hc`, taking only the type from the server',
  },
];

export const hono = (): Pack => ({
  name: 'hono',
  about: "The server's HTTP API, built with Hono",
  directory: import.meta.dirname,
  needs: [bun()],
  folders: { routes: '{http}/routes', serverStart: '{server}/main' },
  detects: { packages: ['hono'] },
  tenets,
});
