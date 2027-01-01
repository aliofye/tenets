import { imports, lines, sharedBy } from '../../checks';
import type { Tenet } from '../../engine/types';
import { COLOCATION, FEATURES } from '../sources';
import { lostIntervals } from './calls';

/** Who owns what, what happens when two act at once, and how much to build. */
export const designTenets: Tenet[] = [
  {
    id: 'architecture/single-source-of-truth',
    says: 'Every fact and every decision has a single source of truth',
    why: 'Two copies of a type, a limit or who may do what agree only on the day they are written. After that a button offers what the server refuses',
    how: "Decide it once, on the side that owns the data, and send it to the rest. Search before you write one. What can be computed isn't stored",
    sign: 'one change to a rule needs the same edit in two files',
    source: { name: "Hunt and Thomas, Don't Repeat Yourself", url: 'https://en.wikipedia.org/wiki/Don%27t_repeat_yourself' },
    review: {},
  },
  {
    id: 'architecture/no-lost-updates',
    says: 'No update is lost to a race condition',
    why: "Between reading something and writing what you made of it, someone else can write too. It works in every test, then loses a person's change on a busy day",
    how: 'Use one write that states what it expects to find (optimistic locking), a transaction, or one queue for each thing that changes (`bunx tenets copy serial`, which holds within one process)',
    source: [
      { name: 'Fowler, Optimistic Offline Lock', url: 'https://martinfowler.com/eaaCatalog/optimisticOfflineLock.html' },
      { name: 'CWE-367, Time-of-check Time-of-use', url: 'https://cwe.mitre.org/data/definitions/367.html' },
    ],
    review: { changes: /write|save|update|insert|delete|\bset\w*\(|\bawait\b/i },
  },
  {
    id: 'architecture/idempotency',
    says: 'Work that may run twice is idempotent',
    why: 'A retry, a double click or a queue will run it twice, and the second time must do no harm',
    how: 'Give it a key, and answer the second call with what the first one did',
    source: { name: "Amazon Builders' Library, Idempotent APIs", url: 'https://aws.amazon.com/builders-library/making-retries-safe-with-idempotent-APIs/' },
    review: { changes: /\.post\(|insert|create|send|charge|queue|retry|\bjob/i },
  },
  {
    id: 'architecture/structured-concurrency',
    says: 'Whatever starts long work owns stopping it and cleaning up',
    why: 'Work with no owner outlives what it was for, and nobody hears when it fails',
    how: 'Pass an `AbortSignal` down, and clean up in a `finally`',
    source: {
      name: 'Smith, Notes on structured concurrency',
      url: 'https://vorpus.org/blog/notes-on-structured-concurrency-or-go-statement-considered-harmful/',
    },
    check: lines({ pattern: lostIntervals }),
    review: { changes: /Abort|setInterval|setTimeout|spawn|subscribe|\bon\(|for await|while \(|new Worker/ },
    example: {
      'server/poll.ts': `declare const poll: () => void;

export const starts = () => {
  setInterval(poll, 1000); // ✗ nothing can stop it
};
export const owns = () => {
  const timer = setInterval(poll, 1000);
  return () => clearInterval(timer);
};
`,
    },
  },
  {
    id: 'architecture/yagni',
    says: "You aren't gonna need it",
    why: 'An option, a layer or a fallback for a need nobody has costs work now and gets in the way of every change after',
    how: 'Build it when the need is here',
    source: { name: 'Fowler, Yagni', url: 'https://martinfowler.com/bliki/Yagni.html' },
    review: {},
  },
  {
    id: 'architecture/no-wrong-abstraction',
    says: 'Duplication is cheaper than the wrong abstraction',
    why: 'Everyone who uses a shared piece has to agree on every change to it. Two of the same can be a coincidence',
    how: 'Follow the rule of three: share the third time you write it, when you can see what is really the same',
    source: [
      { name: 'Metz, The Wrong Abstraction', url: 'https://sandimetz.com/blog/2016/1/20/the-wrong-abstraction' },
      { name: 'Fowler, Rule of three', url: 'https://en.wikipedia.org/wiki/Rule_of_three_(computer_programming)' },
    ],
    review: {},
  },
  {
    id: 'architecture/single-responsibility',
    says: 'Gather what changes for the same reason, and separate what changes for different ones',
    why: 'One change then touches one place',
    how: 'Split a file by its reasons to change. Its length is only a hint that it has more than one',
    sign: 'two halves of a split always change together',
    source: {
      name: 'Martin, The Single Responsibility Principle',
      url: 'https://blog.cleancoder.com/uncle-bob/2014/05/08/SingleReponsibilityPrinciple.html',
    },
    review: {},
  },
  {
    id: 'architecture/colocation',
    says: 'Code sits as close as it can to where it is used',
    why: 'You then find it, change it and delete it with what it is for',
    how: "Keep a feature's screen, logic and tests in one folder, and move a part to {shared}/ when a second side really uses it",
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
    id: 'architecture/shared-code-imports-no-app',
    says: '{shared}/ imports none of the apps that use it',
    why: 'Code flows one way, from shared to the app. Every side runs it, so it can depend on none of them',
    how: 'Pass in what it needs, or move it to the side it belongs to',
    source: FEATURES,
    // A project without that folder shares nothing, so there is nothing to ask it about.
    check: { finds: imports({ files: ['{shared}'], disallow: ['{server}', '{web}', '{mobile}'] }).finds },
    example: { '{shared}/limits.ts': "import { env } from '../server/env'; // ✗\nimport { units } from './units';\n" },
  },
  {
    id: 'architecture/dependencies-are-a-decision',
    says: 'Adding a dependency is a decision',
    why: 'You take on its bugs, its updates, its own dependencies and its ideas',
    how: 'Use what is there first. Look at who keeps it, how it is tested and what it brings, and ask',
    source: { name: 'Cox, Our Software Dependency Problem', url: 'https://research.swtch.com/deps' },
    review: { files: ['**/package.json'], changes: /^\s*"[^"]+":\s*"(?:[\^~]?\d|workspace:|github:|npm:)/ },
  },
];
