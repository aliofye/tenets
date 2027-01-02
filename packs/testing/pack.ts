import { lines, lint, mutants, slowTestRun, slowTests, TESTS } from '../../checks';
import type { Pack, Source, Tenet } from '../../engine/types';
import { typescript } from '../typescript/pack';
import { pyramid, regression, sharedState } from './suite';

const jest = (rule: string): Source => ({
  name: `eslint-plugin-jest, ${rule}`,
  url: `https://github.com/jest-community/eslint-plugin-jest/blob/main/docs/rules/${rule}.md`,
});
const google = (chapter: number, name: string): Source => ({
  name: `Software Engineering at Google, ${name}`,
  url: `https://abseil.io/resources/swe-book/html/ch${chapter}.html`,
});
const playwright = (part: string): Source => ({ name: 'Playwright, Best Practices', url: `https://playwright.dev/docs/best-practices#${part}` });

/** A rule for each runner whose tests the linter knows, by what they import. */
const everyRunner = (rule: string, setting: unknown): Record<string, unknown> => ({ [`vitest/${rule}`]: setting, [`bun:test/${rule}`]: setting });

/** Waiting for a time instead of for what happens. */
const SLEEPS = /\bwaitForTimeout\(|\bawait\s+(?:Bun\.)?(?:sleep|delay|wait)\(\s*[1-9]|\bsetTimeout\(\s*(?:resolve|done|r)\s*,\s*[1-9]/;

const tenets: Tenet[] = [
  {
    id: 'testing/test-behavior-not-implementation',
    says: 'A test uses the code as those who call it do, and checks what comes of it',
    why: 'It then fails when the behaviour is wrong, and only then: one that knows the insides fails on every rewrite, and passes when the thing is broken',
    how: 'Go through what the module exports, or what a person sees and presses. Name the test for what should happen',
    sign: 'you changed how it works, not what it does, and a test failed',
    source: [google(12, 'Unit Testing'), { name: 'Dodds, Testing Implementation Details', url: 'https://kentcdodds.com/blog/testing-implementation-details' }],
    review: { files: TESTS },
  },
  {
    id: 'testing/accessible-queries',
    says: 'A test finds things on the page as a person does: by role, label or text',
    why: 'A class or a place in the markup changes without anyone noticing, and a button nobody can find by its name is broken for some',
    how: '`getByRole` first, then `getByLabelText` and `getByText`. `getByTestId` is for when nothing else can',
    source: [
      { name: 'Testing Library, Priority', url: 'https://testing-library.com/docs/queries/about#priority' },
      { name: 'Dodds, Common mistakes with React Testing Library', url: 'https://kentcdodds.com/blog/common-mistakes-with-react-testing-library' },
    ],
    check: lines({ pattern: /\bcontainer\.(?:querySelector(?:All)?|getElementsBy\w+|firstChild|children)\b/, files: TESTS, inTexts: true }),
    example: {
      'web/Card.test.tsx':
        "const { container } = render(<Card />);\nexpect(container.querySelector('.price')).not.toBeNull(); // ✗\nexpect(screen.getByRole('button', { name: 'Buy' })).toBeVisible();\n",
      'web/card.ts': "export const price = container.querySelector('.price');\n",
    },
  },
  {
    id: 'testing/no-sleep',
    says: 'A test waits for what happens, never for a time',
    why: 'Too short, and it fails on a busy computer. Too long, and everyone waits every time',
    how: 'Await the thing itself, ask again until it is so (`expect.poll`, `findBy…`), or hand the code a clock',
    source: [
      { name: 'Fowler, Eradicating Non-Determinism in Tests', url: 'https://martinfowler.com/articles/nonDeterminism.html' },
      { name: 'Playwright, waitForTimeout', url: 'https://playwright.dev/docs/api/class-page#page-wait-for-timeout' },
    ],
    // A pretend server may sleep to be slow, and a line does not say which it is.
    severity: 'warn',
    check: lines({ pattern: SLEEPS, files: TESTS, inTexts: true }),
    example: {
      'server/jobs.test.ts': [
        'await Bun.sleep(100); // ✗',
        'await new Promise((resolve) => setTimeout(resolve, 50)); // ✗',
        'await page.waitForTimeout(1000); // ✗',
        'await new Promise((resolve) => setTimeout(resolve, 0));',
        "await expect(page.getByText('Saved')).toBeVisible();",
      ].join('\n'),
      'server/jobs.ts': 'await Bun.sleep(100);\n',
    },
  },
  {
    id: 'testing/fast-tests',
    says: 'A test takes under a second',
    why: 'Slow tests are run less, so a mistake is found later, and everyone waits at every commit',
    how: 'Look at what it waits for, and hand that in: a page that looks again every few seconds does so every few milliseconds in a test, a password is hashed with the least work, and a database is in memory. One that tests what happens between two looks keeps a slower one',
    source: { name: 'Fowler, Unit Test: Speed', url: 'https://martinfowler.com/bliki/UnitTest.html' },
    // How long one takes differs from computer to computer.
    severity: 'warn',
    check: slowTests(),
  },
  {
    id: 'testing/mutation-testing',
    says: 'A test fails when the code it covers is broken',
    why: 'Code can run in a test that would pass whatever it did, and the next mistake there goes out unseen',
    how: 'The review breaks the lines that changed, one at a time, and names each bug no test noticed. Add a test of what a person or a caller would see go wrong there. Leave it when nothing would, and never test a detail only to have one fail',
    source: [
      { name: 'Stryker, What is mutation testing?', url: 'https://stryker-mutator.io/docs/' },
      { name: 'Google, State of Mutation Testing', url: 'https://research.google/pubs/state-of-mutation-testing-at-google/' },
    ],
    check: mutants(),
  },
  {
    id: 'testing/no-focused-tests',
    says: 'No test is run alone with `.only`',
    why: 'All the others are then skipped, and the run is green',
    how: 'For Playwright, set `forbidOnly` where the tests run on a push',
    source: jest('no-focused-tests'),
    check: lint(everyRunner('no-focused-tests', 'error')),
    example: {
      'sum.test.ts':
        "import { expect, it } from 'vitest';\n\nit.only('adds', () => { // ✗\n  expect(1 + 1).toBe(2);\n});\nit('adds again', () => {\n  expect(2 + 2).toBe(4);\n});\n",
      'sumBun.test.ts':
        "import { expect, it } from 'bun:test';\n\nit.only('adds', () => { // ✗\n  expect(1 + 1).toBe(2);\n});\nit('adds again', () => {\n  expect(2 + 2).toBe(4);\n});\n",
    },
  },
  {
    id: 'testing/no-disabled-tests',
    says: 'No test is skipped and forgotten',
    why: 'It looks like cover, and there is none',
    how: 'Mend it or delete it. One that waits for something is `it.todo`, with what it waits for',
    source: jest('no-disabled-tests'),
    severity: 'warn',
    check: lint(everyRunner('no-disabled-tests', 'error')),
    example: {
      'sum.test.ts':
        "import { expect, it } from 'vitest';\n\nit.skip('adds', () => { // ✗\n  expect(1 + 1).toBe(2);\n});\nit.todo('adds fractions, once we have them');\n",
      'sumBun.test.ts':
        "import { expect, it } from 'bun:test';\n\nit.skip('adds', () => { // ✗\n  expect(1 + 1).toBe(2);\n});\nit.todo('adds fractions, once we have them');\n",
    },
  },
  {
    id: 'testing/expect-expect',
    says: 'Every test checks something',
    why: 'One that checks nothing passes whatever the code does',
    source: jest('expect-expect'),
    check: lint(
      everyRunner('expect-expect', [
        'error',
        { assertFunctionNames: ['expect*', 'assert*', '*.expect*', '*.assert*', 'verify*', '*.getBy*', '*.findBy*', '*.getAllBy*', '*.findAllBy*'] },
      ]),
    ),
    example: {
      'sum.test.ts':
        "import { expect, it } from 'vitest';\n\nimport { sum } from './sum';\n\nit('adds', () => { // ✗\n  sum(1, 1);\n});\nit('adds again', () => {\n  expect(sum(2, 2)).toBe(4);\n});\n",
      'sumBun.test.ts':
        "import { expect, it } from 'bun:test';\n\nimport { sum } from './sum';\n\nit('adds', () => { // ✗\n  sum(1, 1);\n});\nit('adds again', () => {\n  expect(sum(2, 2)).toBe(4);\n});\n",
      'sum.ts': 'export const sum = (one: number, two: number) => one + two;\n',
    },
  },
  {
    id: 'testing/prefer-real-implementations',
    says: 'A test uses the real thing where it can, a fake where it must, and a mock last',
    why: 'A mock does what you think the other side does, so the test passes when you are wrong',
    how: 'Run the real module, and a real database in memory. Fake only what is slow, costs money or belongs to someone else, at the gateway, and check the gateway itself against the real one now and then',
    sign: 'a test sets up more than it checks',
    source: [google(13, 'Test Doubles'), playwright('avoid-testing-third-party-dependencies')],
    // Its gateways are for faking, and go by. Another module may be slow too, and a path doesn't say.
    severity: 'warn',
    check: lines({
      pattern: /\b(?:mock\.module|(?:jest|vi)\.(?:mock|doMock))\(\s*['"`]\.{1,2}\/(?!.*\b(?:api|integrations|gateways?|clients?)\b)/,
      files: TESTS,
      inTexts: true,
    }),
    review: { files: TESTS, changes: /mock|spy|fake|stub/i },
    example: { 'server/orders.test.ts': "mock.module('./price', () => ({ price: () => 1 })); // ✗\nmock.module('stripe', () => ({ charge }));\n" },
  },
  {
    id: 'testing/isolated-tests',
    says: 'Each test makes what it needs, and passes alone and in any order',
    why: 'One that needs another fails for a reason that is nowhere in it',
    how: 'Make the data in the test, and clean up after it even when it fails',
    source: [
      playwright('make-tests-as-isolated-as-possible'),
      { name: 'Fowler, Eradicating Non-Determinism in Tests', url: 'https://martinfowler.com/articles/nonDeterminism.html#LackOfIsolation' },
    ],
    check: lines({ pattern: sharedState, files: TESTS, inTexts: true }),
    review: { files: TESTS, changes: /before|after|mock|env|write|mkdir|globalThis/i },
    example: {
      'cart.test.ts': "let cart = []; // ✗\nit('adds', () => {\n  cart.push(1);\n});\n",
      'list.test.ts': 'let list = [];\nbeforeEach(() => {\n  list = [];\n});\n',
    },
  },
  {
    id: 'testing/test-pyramid',
    says: 'Most tests are small and quick, and a few go through the whole app',
    why: 'Small ones say at once what broke. A few big ones say that the parts fit together, and are too slow and fragile to say much else',
    how: 'Test each rule with plain values, how parts work together with the real parts, and in a browser only what the app cannot do without, such as signing in and paying',
    source: [
      { name: 'Vocke, The Practical Test Pyramid', url: 'https://martinfowler.com/articles/practical-test-pyramid.html' },
      google(11, 'Testing Overview'),
    ],
    check: pyramid,
    review: { files: TESTS, changes: /playwright|page\.|cypress/ },
    example: {
      'e2e/pay.spec.ts': "import { test } from '@playwright/test'; // ✗\n",
      'e2e/signIn.spec.ts': "import { test } from '@playwright/test';\n",
      'cart.test.ts': "import { it } from 'bun:test';\n",
    },
  },
  {
    id: 'testing/regression-test',
    says: 'A bug is mended with a test that failed before',
    why: 'It shows that you found the cause, and it cannot come back unseen',
    how: 'Write the test first, and see it fail for the reason you expect',
    source: { name: 'Vocke, The Practical Test Pyramid', url: 'https://martinfowler.com/articles/practical-test-pyramid.html' },
    // Some fixes change nothing a test could see, such as a colour.
    severity: 'warn',
    check: regression,
  },
];

interface TestingOptions {
  /** All of them together. */
  maxSeconds?: number;
}

const fastRun = (maxSeconds: number): Tenet => ({
  id: 'testing/fast-test-run',
  says: 'All the tests together run in seconds',
  why: 'They run at every commit and push, so slow ones hold up everyone, and are soon run less or skipped',
  how: 'Begin with the slowest files. Make what each test sets up, such as a repo or a database, once, and copy it. Split a file whose tests wait for each other, since files run side by side. A project that really needs longer gives the pack another limit in tenets.config.ts, as in `testing({ maxSeconds: 20 })`',
  source: { name: 'Fowler, Unit Test: Speed', url: 'https://martinfowler.com/bliki/UnitTest.html' },
  // The same tests take twice as long on a busy computer.
  severity: 'warn',
  check: slowTestRun(maxSeconds),
});

export const testing = ({ maxSeconds = 10 }: TestingOptions = {}): Pack => ({
  name: 'testing',
  about: 'Tests that fail when something is broken, and only then',
  directory: import.meta.dirname,
  needs: [typescript()],
  detects: { packages: ['@testing-library/react', '@playwright/test'] },
  tenets: [...tenets, fastRun(maxSeconds)],
});
