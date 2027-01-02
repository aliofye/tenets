import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const RULES = ['no-param-mutation', 'no-module-state', 'injected-clock', 'contradictory-state', 'no-direct-network', 'session-breaks', 'query-errors'];

/** What each rule lets past, and what it finds, as code by itself. */
const CASES = [
  ['no-param-mutation', true, 'export const add = (all: number[]) => { all.push(1); };'],
  ['no-param-mutation', true, 'type Notes = { said: Map<string, number> };\nexport const add = (notes: Notes) => { notes.said.set("a", 1); };'],
  ['no-param-mutation', true, 'export const add = (all: Map<string, number>) => { all.set("a", 1); };'],
  ['no-param-mutation', true, 'export const drop = (order: Order) => { delete order.total; };'],
  ['no-param-mutation', false, 'export const add = () => { const all: number[] = []; all.push(1); return all; };'],
  ['no-param-mutation', false, 'export const go = (router: Router) => { router.push("/"); };'],
  ['no-param-mutation', false, 'export const keep = (cache: Cache) => { cache.set("a", 1); };'],
  ['no-param-mutation', false, 'export const show = (box: Box) => { box.style.color = "red"; box.classList.add("on"); };'],
  ['no-param-mutation', false, 'export const keep = (box: { current: number }) => { box.current = 1; };'],
  ['no-param-mutation', false, 'export const sum = (all: number[]) => all.reduce((seen: Seen, one) => { seen[one] = 1; return seen; }, {});'],
  ['no-param-mutation', false, 'export const orders = createSlice({ reducers: { add: (state) => { state.count += 1; } } });'],
  ['no-module-state', true, 'let count = 0;\nexport const next = () => { count += 1; };'],
  ['no-module-state', true, 'const store = { heard: new Set() };\nexport const hear = (one: unknown) => { store.heard.add(one); };'],
  ['no-module-state', false, 'const known = new Map();\nfor (const one of [1, 2]) known.set(one, one);\nexport const has = (one: number) => known.has(one);'],
  ['no-module-state', false, 'const client = new QueryClient();\nexport const forget = () => { client.clear(); };'],
  ['no-module-state', false, 'const kept = new WeakMap();\nexport const keep = (one: object) => { kept.set(one, 1); };'],
  ['injected-clock', true, 'export const id = () => crypto.randomUUID();'],
  ['injected-clock', true, 'export const now = () => new Date();'],
  ['injected-clock', false, 'export const late = ({ due, now = Date.now() }: Due) => due < now;'],
  ['injected-clock', false, 'export const timed = (clock = Date.now) => clock();'],
  ['injected-clock', false, 'export const day = (at: string) => new Date(at);'],
  ['contradictory-state', true, 'export const useA = () => { const [loading, setL] = useState(false); const [failed, setF] = useState(false); };'],
  ['contradictory-state', false, 'export const useA = () => { const [loading, setL] = useState(false); const [open, setO] = useState(false); };'],
  ['contradictory-state', false, 'export const useA = () => useState(false);\nexport const useB = () => { const [sent, setS] = useState(false); };'],
  ['no-param-mutation', true, 'export const f = (orders: Order[]) => { for (const order of orders) order.total = 0; };'],
  ['no-param-mutation', true, 'export const f = (order: Order) => { Object.assign(order, { total: 0 }); };'],
  ['no-param-mutation', true, 'export const f = (order: Order) => { const { lines } = order; lines.push(1); };'],
  ['no-param-mutation', true, 'export const f = (order: Order) => { [order.a, order.b] = [order.b, order.a]; };'],
  ['no-param-mutation', true, 'export const f = (order: Order) => { ({ total: order.total } = next()); };'],
  ['no-param-mutation', true, 'export const f = (all: number[]) => { all.fill(0); };'],
  ['no-param-mutation', true, 'export const f = (seen: Set<string>) => seen.delete("a");'],
  ['no-param-mutation', true, 'export const f = (all: Map<string, number>) => all.clear();'],
  ['no-param-mutation', true, 'export const f = (order: Order) => { order.items["push"](1); };'],
  ['no-param-mutation', false, 'export const f = (e) => { e.target.value = ""; };'],
  ['no-param-mutation', false, 'export const f = (dt: DataTransfer) => { dt.dropEffect = "move"; };'],
  ['no-param-mutation', false, 'document.querySelectorAll("button").forEach((button) => { button.disabled = true; });'],
  ['no-param-mutation', false, 'export const f = (input: HTMLInputElement | null) => { if (input) input.value = ""; };'],
  ['no-param-mutation', false, 'export const f = (deps: Deps) => { deps.cache.set("a", 1); deps.sessions.delete("a"); };'],
  ['no-param-mutation', false, 'export const f = (session: Session) => { session.userId = 1; };'],
  ['no-param-mutation', false, 'export const f = (...names: string[]) => { names.sort(); return names; };'],
  ['no-param-mutation', false, 'export const f = (all: number[]) => all.reduce(([even, odd], one) => { odd.push(one); return [even, odd]; }, [[], []]);'],
  ['no-param-mutation', false, 'export const f = ({ offset }: { offset: SharedValue<number> }) => { offset.value = 1; };'],
  ['no-param-mutation', false, 'updateOrders((orders: Draft<Order[]>) => { orders.push(1); });'],
  ['no-param-mutation', false, 'export const f = (config) => { config.resolve.alias = {}; return config; };'],
  ['no-param-mutation', false, 'export const f = (git: Git) => git.push();'],
  ['no-param-mutation', false, 'export const f = (box: { current: Video }) => { const video = box.current; video.muted = true; };'],
  ['no-param-mutation', false, 'export const f = (order: Order) => { const copy = { ...order }; copy.total = 0; return copy; };'],
  ['no-param-mutation', false, 'export const f = (orders: Order[]) => { const all = orders.map(copy); for (const one of all) one.total = 0; return all; };'],
  ['no-module-state', true, 'const sound = { on: true };\nexport const f = () => { delete sound.on; };'],
  ['no-module-state', true, 'const sound = { on: true };\nexport const f = () => { Object.assign(sound, { on: false }); };'],
  ['no-module-state', true, 'let last;\nexport const f = () => { ({ last } = next()); };'],
  ['no-module-state', true, 'class Counter { static seen = new Set(); }\nexport const f = () => { Counter.seen.add(1); };'],
  ['no-module-state', false, 'const table = new Map();\n["a", "b"].forEach((one, at) => table.set(one, at));'],
  ['no-module-state', false, 'const clients = { redis: makeRedis() };\nexport const f = async () => { await clients.redis.set("a", 1); };'],
  ['no-module-state', false, 'const player = new Audio("/x.mp3");\nexport const f = () => { player.currentTime = 0; };'],
  ['injected-clock', true, 'export const f = () => { const at = performance.now(); return at; };'],
  ['injected-clock', true, 'import { randomUUID } from "node:crypto";\nexport const f = () => { const id = randomUUID(); return id; };'],
  ['injected-clock', true, 'export const f = () => { const at = globalThis.Date.now(); return at; };'],
  ['injected-clock', false, 'export const f = (given: { now?: number }) => { const now = given.now ?? Date.now(); return now; };'],
  ['injected-clock', false, 'export const f = ({ randomUUID }: Deps) => randomUUID();'],
  ['injected-clock', false, 'export const deps = { clock: () => Date.now() };'],
  ['contradictory-state', true, 'export const useA = () => { const [isLoading, setL] = useState(false); const [isError, setE] = useState(false); };'],
  ['contradictory-state', false, 'export const useA = () => { const [isLoading, setL] = useState(false); const [isSubmitting, setS] = useState(false); };'],
  ['contradictory-state', false, 'export const useA = () => { const [isSaved, setL] = useState(false); const [isSending, setS] = useState(false); };'],
  ['no-direct-network', true, 'export const f = () => fetch("/a");'],
  ['no-direct-network', true, 'export const f = (ok: boolean) => ok ? fetch("/a") : undefined;'],
  ['no-direct-network', true, 'export const f = () => globalThis.fetch("/a");'],
  ['no-direct-network', true, 'export const f = () => new window.WebSocket("/a");'],
  ['no-direct-network', false, 'export default { fetch(request) { return 1; } };'],
  ['no-direct-network', false, 'export type Client = { fetch(url: string): Promise<Response> };'],
  ['no-direct-network', false, 'export const f = (fetch: Fetch) => fetch("/a");'],
  ['no-direct-network', false, 'export const f = (query: Query) => query.refetch();'],
  ['no-param-mutation', true, 'export const f = (order: Order) => { order.lines.forEach((line) => { line.total = 0; }); };'],
  ['no-param-mutation', true, 'export const f = (order: Order) => { order.lines.filter(isOpen).forEach((line) => { line.total = 0; }); };'],
  ['no-param-mutation', true, 'export const f = (order: Order) => { const { id, ...rest } = order; rest.lines.push(id); };'],
  ['no-param-mutation', false, 'export const f = (p: any) => { const a = b.x; const b = a.y; a.z = 1; };'],
  ['no-param-mutation', false, 'export const f = (order: Order) => { const { id, ...rest } = order; rest.total = 0; delete rest.x; return rest; };'],
  ['no-param-mutation', false, 'export const f = ({ id, ...rest }: Order) => { rest.total = 0; return rest; };'],
  ['no-param-mutation', false, 'export const f = (names: string[]) => { const [first, ...others] = names; others.push(first); return others; };'],
  [
    'no-param-mutation',
    false,
    'export const f = (order: Order) => { const next = structuredClone(order); next.lines.forEach((line) => { line.total = 0; }); return next; };',
  ],
  ['no-param-mutation', false, 'export const f = (rows: Row[]) => rows.map((row) => ({ ...row })).map((row) => { row.x = 1; return row; });'],
  ['no-param-mutation', false, 'const links = document.querySelectorAll("a");\nlinks.forEach((link) => { link.rel = "x"; });'],
  ['injected-clock', true, 'import crypto from "node:crypto";\nexport const f = () => { const id = crypto.randomUUID(); return id; };'],
  ['injected-clock', true, 'import * as nodeCrypto from "node:crypto";\nexport const f = () => { const id = nodeCrypto.randomBytes(3); return id; };'],
  ['no-module-state', false, 'const table: Record<string, number> = {};\n(() => { table.z = 1; })();'],
  ['contradictory-state', false, 'export const useA = () => { const [isLoading, setL] = useState(false); const [hasLoaded, setH] = useState(false); };'],
  ['contradictory-state', false, 'export const useA = () => { const [loading, setL] = useState(false); const [done, setD] = useState(false); };'],
  [
    'session-breaks',
    true,
    'export {};\nfor await (const message of messages) { if (message.type !== "result") continue; if (message.subtype !== "success") break; }',
  ],
  ['session-breaks', true, 'export {};\nfor await (const message of messages) if (message.type === "result") break;'],
  ['session-breaks', true, 'export {};\nrun: for await (const message of messages) { for (const part of parts) if (message.type === "result") break run; }'],
  [
    'session-breaks',
    false,
    'export {};\nfor await (const message of messages) { switch (message.type) { case "result": end(message); break; default: step(message); } }',
  ],
  ['session-breaks', false, 'export {};\nfor await (const message of messages) { if (message.type === "result") for (const one of all) if (one) break; }'],
  ['session-breaks', true, 'export {};\nfor await (const message of query({ prompt })) { if (message.type === "assistant") break; }'],
  ['session-breaks', true, 'export {};\nconst session = query({ prompt });\nfor await (const message of session) { if (message.type === "assistant") break; }'],
  ['session-breaks', true, 'export {};\nfor await (const message of sdk.query({ prompt })) { if (message.type === "assistant") break; }'],
  ['session-breaks', true, 'export {};\nfor await (const message of messages) { if ("result" === message.type) break; }'],
  ['session-breaks', true, 'export {};\nfor await (const { type } of messages) { if (type === `result`) break; }'],
  [
    'session-breaks',
    true,
    'export {};\nall: for (const messages of chats) for await (const message of messages) { if (message.type === "result") break all; }',
  ],
  ['session-breaks', false, 'export {};\nfor await (const line of lines) { if (line === "") break; }'],
  ['session-breaks', false, 'export {};\nfor await (const message of messages) { if (message.type === "result") end("take a break"); } // break'],
  ['session-breaks', false, 'export {};\nfor (const message of messages) { if (message.type === "result") break; }'],
  ['query-errors', true, 'export const useA = () => { const { data = [] } = useQuery(orders()); return data; };'],
  ['query-errors', true, 'export const useA = () => useQuery({ ...orders(), throwOnError: false }).data ?? [];'],
  ['query-errors', false, 'export const useA = () => useQuery({ ...orders(), throwOnError: true }).data ?? [];'],
  ['query-errors', false, 'export const useA = () => useQuery({ ...orders(), throwOnError: isFatal }).data ?? [];'],
  ['query-errors', false, 'export const useA = () => { const { data = [] } = useLoaderData(); return data; };'],
  ['query-errors', false, 'export const useA = () => useFetcher().data ?? [];'],
];

const nameOf = (index) => `case${index}.ts`;
const root = mkdtempSync(join(tmpdir(), 'rules-'));
const said = { text: '' };

beforeAll(async () => {
  writeFileSync(
    join(root, 'rules.json'),
    JSON.stringify({
      jsPlugins: [join(import.meta.dirname, 'plugin.js')],
      categories: { correctness: 'off' },
      rules: Object.fromEntries(RULES.map((rule) => [`tenets/${rule}`, 'error'])),
    }),
  );
  for (const [index, { 2: code }] of CASES.entries()) {
    writeFileSync(join(root, nameOf(index)), code);
  }
  const run = Bun.spawn(['bun', 'lint', '--no-script', '-c', 'rules.json', '--format', 'json', '.'], { cwd: root, stdout: 'pipe', stderr: 'pipe' });
  said.text = await new Response(run.stdout).text();
  // Starting a program takes seconds when every other test starts some too.
}, 30_000);
afterAll(() => rmSync(root, { recursive: true, force: true }));

describe('the lint rules', () => {
  it.each(CASES.map(([rule, wrong, code], index) => [rule, wrong ? 'finds' : 'lets past', code, index]))('%s %s: %s', (rule, does, _code, index) => {
    const all = JSON.parse(said.text.slice(said.text.indexOf('{')));
    const found = [...new Set(all.diagnostics.filter(({ filename }) => filename.endsWith(nameOf(index))).map(({ code }) => code))];
    expect(found).toEqual(does === 'finds' ? [`tenets(${rule})`] : []);
  });
});

it('counts the lines of a function right, whatever letters come before it', async () => {
  const folder = mkdtempSync(join(tmpdir(), 'lines-'));
  const settings = {
    jsPlugins: [join(import.meta.dirname, 'plugin.js')],
    categories: { correctness: 'off' },
    rules: { 'tenets/function-length': ['error', { max: 5 }] },
  };
  const after = Array.from({ length: 40 }, (_, index) => `export const n${index} = ${index};`).join('\n');
  try {
    writeFileSync(join(folder, 'rules.json'), JSON.stringify(settings));
    writeFileSync(join(folder, 'short.ts'), `export const one = () => {\n  say('${'😀'.repeat(200)}');\n};\n${after}\n`);
    writeFileSync(join(folder, 'long.ts'), `// ${'😀'.repeat(200)}\nexport const two = () => {\n${'  say();\n'.repeat(6)}};\n${after}\n`);
    const run = Bun.spawn(['bun', 'lint', '--no-script', '-c', 'rules.json', '--format', 'json', '.'], { cwd: folder, stdout: 'pipe', stderr: 'pipe' });
    const text = await new Response(run.stdout).text();
    const found = JSON.parse(text.slice(text.indexOf('{'))).diagnostics;
    expect(found.map(({ filename, message }) => [filename, /has (?<lines>\d+) lines/.exec(message)?.groups?.lines])).toEqual([['long.ts', '8']]);
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}, 30_000);
