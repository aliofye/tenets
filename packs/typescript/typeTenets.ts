import { lint, suppressions, tool } from '../../checks';
import type { Tenet } from '../../engine/types';
import { allOn, eslint, typescriptEslint } from '../sources';

const UNSAFE = ['argument', 'assignment', 'call', 'member-access', 'return'].map((name) => [`typescript/no-unsafe-${name}`, 'error'] as const);

/** What makes a type worth trusting. */
/** What a router catches by design: React Router's own docs throw a `Response`, or its `data`, to show the error page. */
const THROWN_BY_ROUTERS = [
  { from: 'lib', name: 'Response' },
  { from: 'package', package: 'react-router', name: 'DataWithResponseInit' },
];

export const typeTenets: Tenet[] = [
  {
    id: 'typescript/type-check',
    says: 'The project type checks',
    why: 'A type that is wrong is worse than none, since everything after it trusts it',
    source: { name: 'TypeScript Handbook, Static type-checking', url: 'https://www.typescriptlang.org/docs/handbook/2/basic-types.html' },
    check: tool('types'),
  },
  {
    id: 'typescript/no-explicit-any',
    says: 'No `any`, written or passed along',
    why: 'It turns the checks off for all it touches, without a word',
    how: 'Take `unknown`, and narrow it where it comes in',
    source: typescriptEslint('no-explicit-any'),
    check: [
      // Fakes may use it.
      lint({ 'typescript/no-explicit-any': 'error', ...Object.fromEntries(UNSAFE) }, { ignoreTests: true }),
      lint(
        allOn(
          'typescript/no-unsafe-function-type',
          'typescript/no-empty-object-type',
          'typescript/no-invalid-void-type',
          'typescript/use-unknown-in-catch-callback-variable',
        ),
      ),
    ],
    example: {
      'loose.ts': [
        'declare const loose: any; // ✗',
        'declare const takesText: (value: string) => string;',
        'export const given = takesText(loose); // ✗',
        'export const kept: { name: string } = loose; // ✗',
        'export const called: string = String(loose()); // ✗',
        'export const reached: string = String(loose.name); // ✗',
        'export const answered = (): string => loose; // ✗',
        'export const run = (task: Function): Function => task; // ✗',
        'export type Anything = {}; // ✗',
        'export type Maybe = string | void; // ✗',
        'export const hears = (work: Promise<string>) => work.catch((error) => String(error)); // ✗',
      ].join('\n'),
    },
  },
  {
    id: 'typescript/no-non-null-assertion',
    says: 'No `!` to say that a value is there',
    why: 'It only quiets the check. When the value is missing after all, the app fails further on, where nothing says why',
    how: 'Ask whether it is there and say what happens when it is not, or have the type say that it always is',
    source: typescriptEslint('no-non-null-assertion'),
    // A test that is wrong about it fails.
    check: lint({ 'typescript/no-non-null-assertion': 'error' }, { ignoreTests: true }),
    example: {
      'user.ts': `type User = { email?: string };

export const domain = (user: User): string | undefined => user.email!.split('@')[1]; // ✗
export const domainOf = ({ email }: User): string | undefined => email?.split('@')[1];
`,
    },
  },
  {
    id: 'typescript/possible-problems',
    says: 'No code that runs and cannot mean what it says',
    why: 'Nothing fails, so it is found only by someone who wonders about the result',
    source: [eslint('no-self-compare'), eslint('no-constructor-return'), eslint('no-case-declarations'), eslint('no-new-wrappers')],
    check: lint({
      'no-self-compare': 'error',
      'no-constructor-return': 'error',
      'no-case-declarations': 'error',
      'no-new-wrappers': 'error',
      'no-prototype-builtins': 'error',
      ...allOn('no-array-constructor', 'no-multi-str', 'no-unreachable-loop', 'no-labels', 'guard-for-in', 'no-promise-executor-return'),
      ...allOn('typescript/no-unsafe-enum-assignment', 'typescript/no-mixed-enums', 'typescript/prefer-literal-enum-member', 'oxc/no-const-enum'),
      ...allOn('typescript/related-getter-setter-pairs', 'typescript/no-dynamic-delete'),
      'unicorn/no-console-spaces': 'error',
    }),
    example: {
      'odd.ts': `declare const count: number;
declare const order: { total: number };

export const isSame = count === count; // ✗
export class Account {
  constructor() {
    return order; // ✗ not an Account
  }
}
export const priced = (kind: string): number => {
  switch (kind) {
    case 'one':
      const price = 1; // ✗ the other cases see the name, and not the value
      return price;
    default:
      return 2;
  }
};
export const isOff = new Boolean(false); // ✗ is an object, which counts as true
export const has = order.hasOwnProperty('total'); // ✗ the object may have one of its own
export const three = (sizes: number[]) => new Array(...sizes); // ✗ one size makes that many holes
export const poem = '✗ one \\
  two';
export const first = (found: Record<string, number>) => {
  for (const name in found) { // ✗ what it inherits too
    return name; // the first, and never another
  }
  return undefined;
};
export const finds = (rows: number[][]) => {
  rows: for (const row of rows) { // ✗ a function returns
    for (const one of row) {
      if (one === 1) {
        continue rows; // ✗
      }
      console.log('found ', one); // ✗ there are two spaces
    }
  }
};
export const waits = () =>
  new Promise<void>((resolve) => setTimeout(resolve, 1)); // ✗ nobody gets what it returns
enum Size {
  Small = 1,
  Large = Small + 1, // ✗
}
export const size: Size = count; // ✗ any number would do
export enum Mixed {
  One = 1,
  Two = 'two', // ✗
}
export const enum Gone { // ✗ nobody outside can read it
  One = 1,
}
export interface Box {
  get size(): string; // ✗ you set a number, and get a text
  set size(value: number);
}
export const forgets = (found: Record<string, number>, name: string) => {
  delete found[name]; // ✗
};
`,
    },
  },
  {
    id: 'typescript/no-empty',
    says: 'No block and no function is empty without a word',
    why: 'Nobody can tell whether it was forgotten, and a failure that lands in one is heard by nobody',
    how: 'Take it out, or say in it why nothing is done',
    source: [eslint('no-empty'), eslint('no-empty-function')],
    // An empty `catch` is told by architecture/no-swallowed-errors, which asks for the reason too. A fake often does nothing.
    check: [lint({ 'no-empty': ['error', { allowEmptyCatch: true }] }), lint({ 'no-empty-function': 'error' }, { ignoreTests: true })],
    example: {
      'empty.ts': `declare const save: () => Promise<void>;

export const saves = async (isNew: boolean) => {
  if (isNew) {} // ✗
  await save();
};
export const forgets = async () => save().finally(() => {}); // ✗
export const closes = () => {
  // Nothing to do: the store closes by itself.
};
`,
    },
  },
  {
    id: 'typescript/no-suppression-comments',
    says: 'No comment turns a check off: no `eslint-disable`, `@ts-expect-error` or `@ts-ignore`, with a reason or without',
    why: 'Whoever is stopped can then let themselves past, and nobody sees how many there are',
    how: 'Fix the code. When the tenet is wrong for a file, and only then, name that file under `rules` in tenets.config.ts, with the reason: every exception is then in one place. To test that a type is refused, use `expectTypeOf`',
    source: [
      { name: 'ESLint, Disabling Inline Comments', url: 'https://eslint.org/docs/latest/use/configure/rules#disabling-inline-comments' },
      typescriptEslint('ban-ts-comment'),
    ],
    // These files are written by Mock Service Worker and by routers, each with that line at its top.
    check: suppressions({ ignores: ['**/mockServiceWorker.js', '**/*.gen.ts'] }),
    example: {
      'silenced.ts': "// @ts-expect-error -- the types are wrong ✗\nexport const wrong: number = 'one';\n",
      'quiet.ts': '// eslint-disable-next-line no-console -- ✗ it is fine here\nexport const say = () => console.log(1);\n',
    },
  },
  {
    id: 'typescript/no-floating-promises',
    says: 'No floating promises',
    why: 'One that fails unheard leaves the app wrong, and nothing says why',
    how: '`await` it, return it, or catch it',
    source: typescriptEslint('no-floating-promises'),
    check: lint({
      ...allOn(
        'typescript/strict-void-return',
        'typescript/no-confusing-void-expression',
        'typescript/promise-function-async',
        'no-void',
        'promise/no-nesting',
      ),
      // Bun hoists `vi.mock` above the imports and waits for it there, so its own docs call it bare.
      'typescript/no-floating-promises': ['error', { allowForKnownSafeCalls: [{ from: 'package', package: 'bun:test', name: ['mock', 'module'] }] }],
      'typescript/no-misused-promises': 'error',
      'typescript/await-thenable': 'error',
      // In a `try`, a promise handed on fails outside it.
      'typescript/return-await': ['error', 'error-handling-correctness-only'],
      'promise/prefer-catch': 'error',
      // A then() that ends a chain needn't return.
      'promise/always-return': ['error', { ignoreLastCallback: true }],
    }),
    example: {
      'promises.ts': `declare const save: () => Promise<number>;
declare const each: (done: () => void) => void;

export const forgets = () => {
  save(); // ✗ nobody waits for it, or hears that it failed
};

export const waitsForNothing = async () => {
  const count = 1;
  await count; // ✗
};

export const handsOver = () => {
  each(async () => { // ✗ each() drops the promise, and its failure
    await save();
  });
};

export const catchesNothing = async () => {
  try {
    return save(); // ✗ it fails after this has ended
  } catch (error) {
    throw new Error('Not saved', { cause: error });
  }
};

export const catchesInThen = () => {
  save().then( // ✗ the first function's own failure goes unseen
    (count) => count,
    () => 0,
  );
};

export const losesTheAnswer = () => // ✗ gives a promise, and does not say so
  save()
    .then((count) => { // ✗ what comes next gets nothing
      console.log(count);
    })
    .then(() => 1);

export const hides = () => {
  void save(); // ✗ its failure is heard by nobody
};
export const nests = async () =>
  save().then(async (count) => save().then((other) => other).then((other) => count + other)); // ✗
export const gives = () => each(() => 1); // ✗
`,
    },
  },
  {
    id: 'typescript/only-throw-error',
    says: 'Only an `Error` is thrown, or rejects a promise',
    why: 'Anything else has no stack, so nobody can tell where it came from',
    source: typescriptEslint('only-throw-error'),
    check: lint({ 'typescript/only-throw-error': ['error', { allow: THROWN_BY_ROUTERS }], 'typescript/prefer-promise-reject-errors': 'error' }),
    example: {
      'throws.ts': `export const throwsText = () => {
  throw 'no'; // ✗ has no stack
};

export const rejectsText = () => Promise.reject('no'); // ✗
export const notFound = () => {
  throw new Response('There is no such order', { status: 404 });
};
`,
    },
  },
  {
    id: 'typescript/switch-exhaustiveness-check',
    says: 'A `switch` over a union is exhaustive, or has a `default`',
    why: 'A case added later is otherwise forgotten here, and nothing says so',
    source: typescriptEslint('switch-exhaustiveness-check'),
    // A default that says why the rest need nothing is a decision.
    check: lint({ 'typescript/switch-exhaustiveness-check': ['error', { considerDefaultExhaustiveForUnions: true }] }),
    example: {
      'cases.ts': `declare const kind: 'one' | 'two' | 'three';

export const counted = (): number => {
  switch (kind) { // ✗ says nothing of 'three'
    case 'one':
      return 1;
    case 'two':
      return 2;
  }
  return 0;
};
`,
    },
  },
  {
    id: 'typescript/no-unnecessary-condition',
    says: 'No condition or assertion its types already settle',
    why: 'Whoever reads the question thinks it can go either way',
    how: 'Take it out, or correct the type if it really can',
    source: typescriptEslint('no-unnecessary-condition'),
    check: lint({ 'typescript/no-unnecessary-condition': 'error', 'typescript/no-unnecessary-type-assertion': 'error' }),
    example: {
      'doubt.ts': `declare const list: string[];
declare const takesText: (value: string) => string;

export const always = list ? 1 : 2; // ✗
export const sure = takesText('one' as string); // ✗
`,
    },
  },
  {
    id: 'typescript/no-type-coercion',
    says: 'No implicit type coercion with `==`, `+`, `||` or a template',
    why: '`\'1\' == 1` is true, `count || 1` turns zero into one, and a missing name reads "undefined" on the page',
    how: 'Use `===` and `??`, and say what shows when there is nothing',
    source: [eslint('eqeqeq'), typescriptEslint('prefer-nullish-coalescing'), typescriptEslint('restrict-template-expressions')],
    check: [
      lint({
        eqeqeq: ['error', 'always', { null: 'ignore' }],
        'typescript/restrict-plus-operands': 'error',
        // `||` on a string or boolean is deliberate: an empty string falls back too.
        'typescript/prefer-nullish-coalescing': ['error', { ignorePrimitives: { string: true, boolean: true }, ignoreMixedLogicalExpressions: true }],
        'typescript/restrict-template-expressions': ['error', { allowNumber: true, allowBoolean: true, allowNullish: false, allowAny: false }],
      }),
      // Zero and an empty text count as no, and are often a value. Plain JavaScript has no types that say which it is.
      lint({ 'typescript/strict-boolean-expressions': 'error' }, { files: ['**/*.ts', '**/*.tsx', '**/*.mts', '**/*.cts'] }),
    ],
    example: {
      'convert.ts': `declare const text: string | undefined;

export const loosely = (value: unknown) => value == 1; // ✗
export const added = 1 + { name: 'one' }; // ✗
export const fallsBack = (count: number | null): number => count || 1; // ✗ zero falls back too
export const greeting = \`Hello \${text}\`; // ✗ says "undefined"
export const asked = text ? 1 : 2; // ✗ an empty one, or none?
`,
    },
  },
  {
    id: 'typescript/no-deprecated',
    says: 'Nothing deprecated is used',
    why: 'It is gone in some update, on a day you did not choose',
    source: typescriptEslint('no-deprecated'),
    // A fake has the whole interface, its old members too.
    check: lint({ 'typescript/no-deprecated': 'error' }, { ignoreTests: true }),
    example: { 'old.ts': '/** @deprecated Use kept. */\nexport const old = (): number => 1;\nexport const usesOld = old(); // ✗\n' },
  },
];
