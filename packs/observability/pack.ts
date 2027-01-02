import { lines, lint, requires, serverFiles, SERVES } from '../../checks';
import type { Pack, Tenet } from '../../engine/types';
import { server } from '../server/pack';
import { owasp, twelveFactor } from '../sources';
import { secretsInLogs } from './secretsInLogs';
import { REPLACED_NAME } from './semanticConventions';

/** What shows that there is a server here. */
const SERVER = { pattern: SERVES, files: serverFiles };

const tenets: Tenet[] = [
  {
    id: 'observability/structured-logging',
    says: 'A log line is an event with fields, written to standard output through one logger',
    why: 'You then ask for every failed order of one shop, instead of searching sentences. Where the lines go is for whoever runs the app to say',
    how: "`log.error('order failed', { orderId, error })`: the text is always the same, and what changes is in the fields. A copy of `inBackground` logs through it too",
    source: [{ name: 'OpenTelemetry, Logs', url: 'https://opentelemetry.io/docs/concepts/signals/logs/' }, twelveFactor('Logs', 'logs')],
    check: lint({ 'no-console': 'error' }, { files: serverFiles, ignoreTests: true }),
    example: {
      'src/orders/save.server.ts':
        "declare const log: { error: (says: string, about: object) => void };\n\nexport const failed = (id: string) => {\n  console.log(`order ${id} failed`); // ✗\n  log.error('order failed', { id });\n};\n",
    },
  },
  {
    id: 'observability/no-secrets-in-logs',
    says: 'No password, token or personal detail is logged',
    why: 'Logs are copied to more places, read by more people and kept longer than the data they came from',
    how: 'Log the id of a person, never the person. Who reads the id of a session can take it over, so log that only as a hash. Name what may be logged, rather than logging a whole request',
    source: owasp('Logging', 'Logging'),
    check: lines({ pattern: secretsInLogs }),
    example: {
      'server/signIn.ts': [
        'log.info("signing in", { email, password }); // ✗',
        'console.log(request.headers.authorization); // ✗',
        "log.info('the password was wrong', { userId });",
        "log.info('signed in', { userId, cookie: true });",
      ].join('\n'),
    },
  },
  {
    id: 'observability/context-propagation',
    says: 'A request keeps one trace id through every service, job and log line',
    why: 'You can then follow one failure from the button to the query',
    how: 'Use OpenTelemetry, which passes on the `traceparent` header by itself, and give its id to the logger. A job takes the id of what asked for it',
    source: [
      { name: 'OpenTelemetry, Context propagation', url: 'https://opentelemetry.io/docs/concepts/context-propagation/' },
      { name: 'W3C, Trace Context', url: 'https://www.w3.org/TR/trace-context/' },
    ],
    check: requires({
      when: SERVER,
      needs: { pattern: /@opentelemetry\/|@hono\/otel|@sentry\/|\bdd-trace\b|traceparent/ },
      says: 'answers requests, and gives none a trace id',
    }),
    review: { files: serverFiles, changes: /fetch\(|queue|\bjob|\blog\b/i },
    example: { 'src/main.ts': 'Bun.serve({ fetch }); // ✗\n' },
  },
  {
    id: 'observability/semantic-conventions',
    says: 'Fields and measures have the names OpenTelemetry gives them',
    why: 'Every tool then knows what `http.response.status_code` is, and two services can be compared',
    source: { name: 'OpenTelemetry, Semantic Conventions', url: 'https://opentelemetry.io/docs/concepts/semantic-conventions/' },
    how: 'Take them from `@opentelemetry/semantic-conventions`, which marks the ones that were replaced',
    check: lines({ pattern: REPLACED_NAME }),
    review: { files: serverFiles, changes: /attribute|counter|histogram|gauge|span/i },
    example: { 'src/trace.server.ts': "span.setAttribute('http.status_code', 200); // ✗\nspan.setAttribute('http.response.status_code', 200);\n" },
  },
  {
    id: 'observability/golden-signals',
    says: 'Each service shows how long it takes, how much is asked of it, how often it fails, and how full it is',
    why: 'Those four tell that something is wrong for the people who use it, whatever the cause',
    how: 'Count failures apart from the rest: a quick error makes the average look good',
    source: {
      name: 'Google SRE Book, The Four Golden Signals',
      url: 'https://sre.google/sre-book/monitoring-distributed-systems/#xref_monitoring_golden-signals',
    },
    review: { files: serverFiles, changes: /Bun\.serve|\bnew (?:OpenAPI)?Hono\b|counter|histogram|gauge|metric/i },
  },
  {
    id: 'observability/actionable-alerts',
    says: 'An alert means someone must do something now',
    why: 'After ten that meant nothing, nobody reads the one that does',
    how: 'Wake someone for what people notice, such as failed orders, not for a busy processor. The rest goes on a page to look at',
    source: { name: 'Google SRE Workbook, Alerting on SLOs', url: 'https://sre.google/workbook/alerting-on-slos/' },
    review: { files: ['**/*.yml', '**/*.yaml', '**/*.tf', '**/*.json'], changes: /alert|monitor/i },
  },
  {
    id: 'observability/health-checks',
    says: 'The server says apart whether it is alive, and whether it is ready for requests',
    why: 'One that waits for its database should get no requests, and restarting it would only make things worse',
    how: 'Alive looks at nothing else. Ready asks for what it cannot work without',
    source: {
      name: 'Kubernetes, Liveness, Readiness, and Startup Probes',
      url: 'https://kubernetes.io/docs/concepts/configuration/liveness-readiness-startup-probes/',
    },
    check: [
      requires({
        when: SERVER,
        needs: { pattern: /['"`](?:\/[\w-]+)*\/(?:livez?|liveness|health(?:z|check)?)\b/ },
        says: 'has no address that says it is alive',
      }),
      requires({
        when: SERVER,
        needs: { pattern: /['"`](?:\/[\w-]+)*\/(?:readyz?|readiness)\b/ },
        says: 'has no address that says it is ready',
      }),
    ],
    review: { files: serverFiles, changes: /live|ready|health/i },
    example: { 'src/main.ts': 'Bun.serve({ fetch }); // ✗\n', 'src/health.ts': "app.get('/healthz', alive);\n" },
  },
];

export const observability = (): Pack => ({
  name: 'observability',
  about: 'Logs, traces and measures that say what went wrong, and for whom',
  directory: import.meta.dirname,
  needs: [server()],
  detects: { packages: ['@opentelemetry/api', '@opentelemetry/sdk-node', 'pino'] },
  tenets,
});
