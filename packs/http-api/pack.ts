import { apiFiles, lines, requires, serverFiles } from '../../checks';
import type { Pack, Tenet } from '../../engine/types';
import { server } from '../server/pack';

const rfc = (id: number, name: string, part = '') => ({ name: `RFC ${id}, ${name}`, url: `https://www.rfc-editor.org/rfc/rfc${id}.html${part}` });
const aip = (id: number, name: string) => ({ name: `Google AIP-${id}, ${name}`, url: `https://google.aip.dev/${id}` });

/** A route, and no call to the API of someone else, which takes its settings after the address. */
const ROUTE = /\.(?:get|post)\(\s*(?<quote>['"`])\/[^'"`]*\k<quote>\s*,\s*(?!\{)/;

const tenets: Tenet[] = [
  {
    id: 'http-api/safe-methods',
    says: 'A `GET` changes nothing',
    why: 'A browser, a cache or a crawler asks for one whenever it likes, and asks again',
    how: 'Use `POST` to make or do, `PUT` to replace, `PATCH` to change and `DELETE` to take away, each on the address of the thing: `DELETE /orders/7`',
    source: rfc(9110, 'HTTP Semantics: Safe Methods', '#name-safe-methods'),
    // A name only hints at what it does: `/mail/send` may be the page to write it on.
    severity: 'warn',
    check: lines({
      pattern:
        /\.get\(\s*(?<quote>['"`])(?:(?!\k<quote>).)*\/(?:(?:delete|remove|cancel|approve|send)|(?:create|add|update|delete|remove|cancel|approve|send)[A-Z]\w*)\k<quote>/,
      files: serverFiles,
    }),
    example: {
      'src/routes/orders.ts': [
        'const app = new Hono();',
        "app.get('/orders/:id/cancel', cancel); // ✗",
        "app.get('/orders/delete', gone); // ✗",
        "app.delete('/orders/:id', gone);",
        "app.get('/deleteOrder', gone); // ✗",
        "app.get('/orders/:id/settings', settings);",
        "app.get('/orders/create', form);",
        "app.get('/orders/:id/update-history', history);",
        "app.get('/add-ons', addOns);",
        "app.post('/orders/:id/cancel', cancel);",
      ].join('\n'),
    },
  },
  {
    id: 'http-api/pagination',
    says: 'A list comes in pages from its first day',
    why: 'It grows until it takes the server down, and adding pages later breaks everyone who reads it',
    how: 'Take a size, with a limit of your own, and give back a token for the next page. A token that says where the last one ended holds when rows are added; an offset does not',
    source: aip(158, 'Pagination'),
    review: { files: apiFiles, changes: /\.get\(|\[\]|array\(/i },
  },
  {
    id: 'http-api/backwards-compatibility',
    says: 'A change to an API breaks nobody who uses it',
    why: 'An app on a phone is not updated when the server is',
    how: 'Add, and never rename, remove or require more. What must go is marked deprecated, and goes only in a new major version, beside the old one until its callers have moved',
    source: aip(180, 'Backwards compatibility'),
    review: { files: apiFiles },
  },
  {
    id: 'http-api/openapi',
    says: 'An API that others use is described with OpenAPI',
    why: 'People and programs can then see what it does without its code, try it, and make a client from it',
    how: 'Keep it beside the code in one way only: made from the schemas that check the requests, it never falls behind. With Hono and Zod, `@hono/zod-openapi`',
    source: { name: 'OpenAPI Specification', url: 'https://spec.openapis.org/oas/latest.html' },
    check: requires({
      when: { pattern: ROUTE, files: serverFiles },
      needs: { pattern: /openapi/i },
      says: 'answers others, and nothing here describes it with OpenAPI',
    }),
    review: { files: serverFiles, changes: /openapi/i },
    example: { 'src/routes/orders.ts': "const app = new Hono();\napp.get('/orders', list); // ✗\n" },
  },
  {
    id: 'http-api/rate-limiting',
    says: 'Each caller has a limit, and is told when it is reached',
    why: 'One of them, or a bug in it, otherwise takes the service from all the rest',
    how: 'Answer 429 with `Retry-After`. Be strictest with signing in, and with what costs money',
    source: rfc(6585, '429 Too Many Requests', '#section-4'),
    check: requires({
      when: { pattern: ROUTE, files: serverFiles },
      needs: { pattern: /rate-?_?limit|Retry-After|\b429\b/i },
      says: 'answers anyone as often as they ask',
    }),
    review: { files: serverFiles, changes: /\.post\(|limit|\b429\b|sign-?in|log-?in/i },
    example: { 'src/routes/orders.ts': "const app = new Hono();\napp.get('/orders', list); // ✗\n" },
  },
  {
    id: 'http-api/idempotency-key',
    says: 'A request that must happen once can carry a key, and the second with that key gets the first one’s answer',
    why: 'When the connection drops, the caller cannot tell whether it worked, and has to ask again',
    how: 'Keep the key with what came of it, in the same transaction',
    source: { name: 'Stripe, Idempotent requests', url: 'https://docs.stripe.com/api/idempotent_requests' },
    review: { files: serverFiles, changes: /\.post\(/ },
  },
];

export const httpApi = (): Pack => ({
  name: 'http-api',
  about: 'An HTTP API that others build on, whatever framework it is made with',
  directory: import.meta.dirname,
  needs: [server()],
  tenets,
});
