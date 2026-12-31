import { lines, requires } from '../../checks';
import type { Source, Tenet } from '../../engine/types';
import { twelveFactor } from '../sources';
import { unboundedFetches } from './timeouts';

const AWS: Source = {
  name: 'Amazon Builders’ Library, Timeouts, retries, and backoff with jitter',
  url: 'https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/',
};

/** How a server starts, stops, and lives with others that fail. */
export const operationTenets: Tenet[] = [
  {
    id: 'server/config-in-the-environment',
    says: 'Settings come from the environment, and are read and checked in one place as the server starts',
    why: 'A missing one then stops the start with its name, instead of failing the first customer who needs it',
    how: 'Parse `process.env` with a schema in `{server}/config.ts`, and import the typed result',
    source: [
      twelveFactor('Config', 'config'),
      { name: 'King, Parse, don’t validate', url: 'https://lexi-lambda.github.io/blog/2019/11/05/parse-don-t-validate/' },
    ],
    check: lines({
      // Handing all of it to another program reads no setting.
      pattern: /\b(?:process|Bun|import\.meta)\.env(?:\.(?!NODE_ENV\b)\w|\[(?!['"]NODE_ENV))|\}\s*=\s*(?:process|Bun|import\.meta)\.env\b/,
      files: ['{server}'],
      ignores: ['{server}/**/config.ts', '{server}/**/config.*.ts', '{server}/**/config/**', '{server}/**/env.ts', '{server}/**/env.*.ts', '*.config.ts'],
    }),
    example: {
      '{server}/mail/send.ts':
        'export const key = process.env.MAIL_KEY; // ✗\nexport const isLive = process.env.NODE_ENV === "production";\nexport const isTest = process.env["NODE_ENV"] === "test";\nexport const print = () => run({ env: process.env });\n',
      '{server}/config.ts': 'export const config = schema.parse(process.env);\n',
    },
  },
  {
    id: 'server/graceful-shutdown',
    says: 'On `SIGTERM` the server takes no new work, ends what it has, and then stops',
    why: 'Every deploy otherwise cuts off whoever is in the middle of something',
    how: '`await server.stop()` in Bun waits for the requests it has. Then close the database, and give all of it a limit',
    source: twelveFactor('Disposability', 'disposability'),
    check: requires({
      when: { pattern: /\bBun\.serve\(|\bcreateServer\(|\bserve\(\{/, files: ['{server}'] },
      needs: {
        pattern:
          /\bon(?:ce)?\(\s*['"`]SIGTERM\b|\[[^\]]*['"`]SIGTERM['"`][^\]]*\]|['"`](?:close-with-grace|http-graceful-shutdown|@godaddy\/terminus|http-terminator)['"`]/,
      },
      says: 'starts a server, and nothing here hears `SIGTERM`',
    }),
    review: { files: ['{server}'], changes: /SIGTERM|\.stop\(|\bexit\(|\bserve\(/ },
    example: { '{server}/main.ts': 'export const server = Bun.serve({ fetch }); // ✗\n' },
  },
  {
    id: 'server/timeouts',
    says: 'Every call to another system has a time limit',
    why: 'One that never answers otherwise holds everything that waits for it, until nothing is left',
    how: '`fetch(url, { signal: AbortSignal.timeout(5_000) })`. Pick the limit from how long it takes on a slow day',
    source: [AWS, { name: 'MDN, AbortSignal.timeout()', url: 'https://developer.mozilla.org/en-US/docs/Web/API/AbortSignal/timeout_static' }],
    check: lines({ pattern: unboundedFetches, files: ['{server}'] }),
    example: {
      '{server}/rates/fetchRates.ts': [
        "export const rates = () => fetch('https://rates.example/today'); // ✗",
        "export const fine = () => fetch('https://rates.example/today', { signal: AbortSignal.timeout(5_000) });",
      ].join('\n'),
    },
  },
  {
    id: 'server/retries',
    says: 'A retry waits longer each time, by a random amount, and gives up',
    why: 'A system that is down comes back to everyone asking at once, and goes down again',
    how: 'Retry only what may run twice, in one layer, and only for an error that may pass',
    source: AWS,
    review: { files: ['{server}'], changes: /retr(?:y|ies)|attempt|backoff/i },
  },
];
