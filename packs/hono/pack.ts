import { imports, importsIn, lines, lint, requires, serverFiles } from '../../checks';
import type { Import } from '../../checks';
import { fileIn } from '../../engine/paths';
import type { Check, Pack, Tenet } from '../../engine/types';
import { server } from '../server/pack';
import { PORTS_AND_ADAPTERS, SERVICE_LAYER } from '../sources';

/** The folders whose services these imports reach: `runs` for `server/runs/runsService`. */
const areasOf = (found: Import[], folder: string): string[] => {
  const services = found.map(({ target }) => target).filter((target) => target.startsWith(`${folder}/`) && target.endsWith('Service'));
  return [...new Set(services.map((target) => target.slice(folder.length + 1).replace(/\/[^/]*$/, '')))];
};

/** A route that calls two areas is deciding how they work together, which is a service's work. */
const oneArea: Check = {
  finds: (repo) => {
    const isRoute = fileIn(repo.where(['{routes}']));
    return repo.modules.filter(isRoute).flatMap((file) => {
      const areas = repo.where(['{server}']).flatMap((folder) => areasOf(importsIn(repo, file), folder));
      return areas.length > 1 ? [{ file, says: `calls ${areas.join(' and ')}` }] : [];
    });
  },
};

const tenets: Tenet[] = [
  {
    id: 'hono/thin-routes',
    withPack: 'structure',
    says: 'Routes are thin: they translate HTTP, and a service does the work',
    why: 'Then a job, a test or a command can ask for the same work without pretending to be a browser',
    how: "Check the request, call one method of one area's service, and answer. Move the rest to that service",
    source: SERVICE_LAYER,
    check: imports({
      files: ['{routes}'],
      allow: ['{http}', '{contracts}', '{shared}', '{util}/domainError', '{server}/**/*Service', 'hono', '@hono/*', 'hono-*', 'zod', 'valibot', 'arktype'],
    }),
    example: {
      '{routes}/orders.ts': "import { ordersService } from '../../orders/ordersService';\nimport { db } from '../../store/db'; // ✗ the service reads it\n",
    },
  },
  {
    id: 'hono/max-statements',
    withPack: 'structure',
    says: 'A handler has at most 8 statements',
    why: 'One with more is deciding something, which is work for the service',
    opinionated: true,
    check: lint({ 'max-statements': ['error', 8] }, { files: ['{routes}'], ignoreTests: true }),
    example: {
      '{routes}/orders.ts': [
        'declare const step: (value: number) => void;',
        'export const decides = () => { // ✗ more than HTTP',
        ...[1, 2, 3, 4, 5, 6, 7, 8, 9].map((count) => `  step(${count});`),
        '};',
      ].join('\n'),
    },
  },
  {
    id: 'hono/one-service-area-per-route',
    withPack: 'structure',
    opinionated: true,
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
    id: 'hono/http-is-an-adapter',
    withPack: 'structure',
    says: 'HTTP is an adapter: beneath {http}/, nothing knows of it',
    why: 'The way requests come in may change without what they ask for, and HTTP is only one way in',
    how: 'To turn a request down, throw a `DomainError` (`bunx tenets copy domainError`) with a code, and let {http}/ pick the status: 400 for `invalid_argument`, 404 for `not_found`, 409 for `failed_precondition`. Hono and its validators throw an `HTTPException`, which keeps the status it has. Anything else thrown is a fault: logged, and answered 500 without its details',
    source: PORTS_AND_ADAPTERS,
    check: [
      imports({ files: ['{server}'], ignores: ['{http}', '{serverStart}'], disallow: ['{http}'] }),
      imports({ files: ['{server}', '{web}', '{mobile}', '{shared}'], disallow: ['hono'], ignores: ['{http}', '{serverStart}', '{web}/api', '{mobile}/api'] }),
    ],
    example: {
      '{server}/orders/ordersService.ts': "import { answer } from '../http/answers'; // ✗\nimport { HTTPException } from 'hono/http-exception'; // ✗\n",
      '{server}/main.ts': "import { app } from './http/app';\n",
      '{web}/api/client.ts': "import { hc } from 'hono/client';\n",
    },
  },
  {
    id: 'hono/problem-details',
    says: 'Errors are Problem Details: `application/problem+json`, with `type`, `title`, `status` and `detail`',
    why: 'Every client then reads them in one place, by a standard it may know already',
    how: 'Build it in one place, with `onError`, which keeps the status of an `HTTPException`. A validator and `notFound` may answer by themselves: give them the same shape',
    source: { name: 'RFC 9457, Problem Details for HTTP APIs', url: 'https://www.rfc-editor.org/rfc/rfc9457.html' },
    check: requires({
      when: { pattern: /\bnew (?:OpenAPI)?Hono\b/ },
      needs: { pattern: /application\/problem\+json|problem-details/ },
      says: 'answers requests, and nothing here answers with `application/problem+json`',
    }),
    review: { files: serverFiles, changes: /error|status|\b[45]\d\d\b/i },
    example: { 'src/app.ts': 'export const app = new Hono(); // ✗\n' },
  },
  {
    id: 'hono/chained-routes',
    says: 'The routes of an area are one chained expression',
    why: 'Its type then holds them all, and the apps get a typed client from it with `hc`, taking only the type from the server',
    source: { name: 'Hono, RPC', url: 'https://hono.dev/docs/guides/rpc#using-rpc-with-larger-applications' },
    how: '`export const orders = new Hono().get(…).post(…)`, and `app.route` in the same chain',
    // Only a typed client needs it, and routes added in a loop cannot be chained.
    severity: 'warn',
    check: lines({ pattern: /^\s*\w+\.(?:get|post|put|patch|delete|route)\(\s*(?<quote>['"`])\/[^'"`]*\k<quote>\s*,/, files: serverFiles }),
    example: {
      'src/orders.ts': "const orders = new Hono();\norders.get('/', list); // ✗\n",
      'src/users.ts': "export const users = new Hono()\n  .get('/', list)\n  .post('/', add);\n",
    },
  },
];

export const hono = (): Pack => ({
  name: 'hono',
  about: "The server's HTTP API, built with Hono",
  directory: import.meta.dirname,
  needs: [server()],
  folders: { routes: '{http}/routes', serverStart: '{server}/main' },
  detects: { packages: ['hono'] },
  tenets,
});
