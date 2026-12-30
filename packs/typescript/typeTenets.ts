import { lint, tool } from '../../checks';
import type { Tenet } from '../../engine/types';

const UNSAFE = ['argument', 'assignment', 'call', 'member-access', 'return'].map((name) => [`typescript/no-unsafe-${name}`, 'error'] as const);

/** What makes a type worth trusting. */
export const typeTenets: Tenet[] = [
  {
    id: 'typescript/types-hold',
    says: 'Every value is what the code says it is',
    why: 'A type that is wrong is worse than none, since everything after it trusts it',
    check: tool('types'),
  },
  {
    id: 'typescript/no-any',
    says: 'No `any`, and nothing that passes for it',
    why: 'It turns the checks off for all it touches, without a word',
    how: 'Take `unknown`, and find out what it is where it comes in',
    check: [
      lint({ 'typescript/no-explicit-any': 'error', ...Object.fromEntries(UNSAFE) }, { ignoreTests: true }), // Fakes may use it.
      lint({ 'typescript/no-unsafe-function-type': 'error', 'typescript/no-empty-object-type': 'error' }),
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
      ].join('\n'),
    },
  },
  {
    id: 'typescript/no-silenced-types',
    says: 'No comment turns the type checker off',
    why: 'It hides the next mistake on that line too',
    check: lint({ 'typescript/ban-ts-comment': 'error' }),
    example: { 'silenced.ts': "// @ts-ignore ✗\nexport const wrong: number = 'one';\n" },
  },
  {
    id: 'typescript/promises-are-handled',
    says: 'Every promise has someone waiting for it, or for its failure',
    why: 'One that fails unheard leaves the app wrong, and nothing says why',
    how: '`await` it, return it, or catch it. Throw an `Error`, which says where it came from',
    check: lint({
      'typescript/no-floating-promises': 'error',
      'typescript/no-misused-promises': 'error',
      'typescript/await-thenable': 'error',
      'promise/prefer-catch': 'error',
      'promise/always-return': ['error', { ignoreLastCallback: true }], // A then() that ends a chain needn't return.
      'typescript/only-throw-error': 'error',
      'typescript/prefer-promise-reject-errors': 'error',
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

export const catchesInThen = () =>
  save().then( // ✗ the first function's own failure goes unseen
    (count) => count + 1,
    () => 0,
  );

export const losesTheAnswer = () =>
  save()
    .then((count) => { // ✗ what comes next gets nothing
      each(() => count);
    })
    .then(() => 1);

export const throwsText = () => {
  throw 'no'; // ✗ has no stack
};

export const rejectsText = () => Promise.reject('no'); // ✗
`,
    },
  },
  {
    id: 'typescript/every-case-is-handled',
    says: 'A switch handles every case, or says what the rest do',
    why: 'A case added later is otherwise forgotten here, and nothing says so',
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
    id: 'typescript/no-needless-doubt',
    says: 'Code never asks what its types already settle',
    why: 'Whoever reads the question thinks it can go either way',
    how: 'Take it out, or correct the type if it really can',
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
    id: 'typescript/no-silent-conversion',
    says: 'No value turns into another kind by itself',
    why: 'Zero reads as nothing, and a missing name reads "undefined" on the page',
    how: 'Use `===` and `??`, and say what shows when there is nothing',
    check: lint({
      eqeqeq: ['error', 'always', { null: 'ignore' }],
      'typescript/restrict-plus-operands': 'error',
      // `||` on a string or boolean is deliberate: an empty string falls back too.
      'typescript/prefer-nullish-coalescing': ['error', { ignorePrimitives: { string: true, boolean: true }, ignoreMixedLogicalExpressions: true }],
      'typescript/restrict-template-expressions': ['error', { allowNumber: true, allowBoolean: true, allowNullish: false, allowAny: false }],
    }),
    example: {
      'convert.ts': `declare const text: string | undefined;

export const loosely = (value: unknown) => value == 1; // ✗
export const added = 1 + { name: 'one' }; // ✗
export const fallsBack = (count: number | null): number => count || 1; // ✗ zero falls back too
export const greeting = \`Hello \${text}\`; // ✗ says "undefined"
`,
    },
  },
  {
    id: 'typescript/nothing-deprecated',
    says: 'Nothing calls what is on its way out',
    why: 'It is gone in some update, on a day you did not choose',
    check: lint({ 'typescript/no-deprecated': 'error' }, { ignoreTests: true }), // A fake has the whole interface, its old members too.
    example: { 'old.ts': '/** @deprecated Use kept. */\nexport const old = (): number => 1;\nexport const usesOld = old(); // ✗\n' },
  },
];
