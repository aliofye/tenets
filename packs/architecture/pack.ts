import { swallowedErrors, pure } from '../../checks';
import type { Pack, Tenet } from '../../engine/types';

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
  // Modules that only work something out, and folders of long texts: a project names its own.
  pure: false,
  prompts: false,
} as const;

const tenets: Tenet[] = [
  {
    id: 'architecture/details-depend-on-decisions',
    says: 'Details depend on decisions',
    why: "What the app decides (its rules, its services) never imports how it is reached (HTTP, a screen, a command) or what it uses (a database, a vendor). The details change most and matter least, and a decision that imports one is at risk with every change to it, and can't be tested without it",
    how: 'Entry points call services, services call what they need, and data comes back plain. When something below needs to reach up, pass it in',
    sign: 'a test of a rule needs a server, a browser or a database',
  },
  {
    id: 'architecture/one-door-to-each-outside-system',
    says: 'Every outside system has one door',
    why: "A vendor, a database, another program: one folder knows it, and the rest asks that folder in the app's own words. It will change, fail or be replaced on its own schedule, and with one door that is one folder's problem. The same goes for work that must happen in one way only",
    how: "Name the operation for what the app wants (`openChange`, not `ghPrCreate`), return the app's types, and make a tenet of it with the `imports` check, which says who may import it",
    sign: "the vendor's name or types turn up in a service or on a screen",
  },
  {
    id: 'architecture/work-out-here-act-there',
    says: 'Work it out in one place, act in another',
    why: 'What only computes gives the same answer every time, so it is tested with plain values, and can be moved, cached or run twice without a thought',
    how: 'A service reads, hands the data to code that only computes, and writes what comes back. The time, chance and settings are inputs too, so pass them in. Name these modules under `pure` in `folders`',
    sign: 'a test has to fake the clock or a file to check a sum',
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
    id: 'architecture/check-at-the-edge',
    says: 'Check at the edge, trust inside',
    why: "A check in the middle protects one path, and says nobody knows what is true. Checked once where it comes in, a wrong value can't get in",
    how: "Turn a request, a file or a model's answer into a typed value, or an error, where it enters, with a schema. Make states that can't happen impossible to write: a union of the real cases, not five optional fields",
    sign: 'the same `if (!value)` appears three calls deep',
  },
  {
    id: 'architecture/one-owner-for-each-fact',
    says: 'One owner for each fact and each decision',
    why: 'Two copies of a type, a limit, a list of states or who may do what agree only on the day they are written. After that a button offers what the server refuses',
    how: "Decide it once, on the side that owns the data, and send it to the rest. Search before you write one. The server sends what can be done, not the state for a screen to work it out from. What can be computed isn't stored",
    sign: 'one change to a rule needs the same edit in two files',
  },
  {
    id: 'architecture/every-failure-goes-somewhere',
    says: 'Every failure has somewhere to go',
    why: 'A failure nobody hears of is found by a customer, weeks later, with no trace of the cause',
    how: 'Show it to the person where they would look, in words that say what to do; throw or return it to a caller that handles it, cause kept; log what failed and why when nobody is waiting; or drop it on purpose, under a `// Dropped: <reason>` line',
    sign: 'a `catch` returns an empty list, and "none" and "couldn\'t look" read the same',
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
  {
    id: 'architecture/read-wait-write-is-a-race',
    says: 'Read, wait, write is a race',
    why: "Between reading something and writing what you made of it, someone else can write too. It works in every test, then loses a person's change on a busy day",
    how: 'One write that states what it expects to find, or one queue for each thing that changes. Work that may run twice does no harm the second time. Whatever starts long work owns stopping it and cleaning up',
  },
  {
    id: 'architecture/grow-by-need',
    says: 'Grow by need, and split by reason',
    why: 'The wrong shared piece costs more than a copy, because everyone who uses it has to agree on every change. Two of the same are a coincidence, and three are a pattern',
    how: "Keep a feature's screen, logic and tests in one folder, and move it to a shared one when a second feature really uses it. Split a file by its reasons to change, never by its length alone. Add no option, layer or fallback for a need nobody has. A dependency is a decision, since you take on its bugs, its updates and its ideas: use what is there first, and ask",
    sign: 'two halves of a split always change together',
  },
];

export const architecture = (): Pack => ({
  name: 'architecture',
  about: 'How to split a codebase, for people and agents (always included)',
  directory: import.meta.dirname,
  folders,
  tenets,
});
