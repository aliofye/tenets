import { imports, lint, lintRest, sharedBy, tool } from '../../checks';
import type { Pack, Tenet } from '../../engine/types';
import { looseSettings, TOOLS } from '../../tools';
import { flowTenets } from './flowTenets';
import { typeTenets } from './typeTenets';

/** What the linter would say by itself, and here says nothing of, each for its reason. */
const QUIET = {
  'no-await-in-loop': 'off', // Awaiting one at a time is a choice: ordered writes, polling, commands that share a folder.
  'oxc/no-map-spread': 'off', // Copying in a map callback is how code avoids mutating; the lists are small.
  'no-underscore-dangle': 'off', // A leading _ marks an unused parameter, and build tools name globals this way.
  'vitest/require-mock-type-parameters': 'off', // vi.fn() takes its type from where it's passed; spelling it out adds nothing.
  'require-await': 'off', // A callback often has to return a promise, and `async` is the plain way to write one.
  'typescript/require-await': 'off', // As require-await.
  'typescript/consistent-return': 'off', // TypeScript's noImplicitReturns checks this, and an effect returns its cleanup on some paths only.
};
/** Generator fakes needn't yield, and helpers sit beside the cases that use them. */
const QUIET_IN_TESTS = { 'require-yield': 'off', 'typescript/no-unsafe-type-assertion': 'off', 'unicorn/consistent-function-scoping': 'off' };

const projectTenets: Tenet[] = [
  {
    id: 'typescript/no-likely-mistakes',
    says: 'Code has no likely mistake the linter knows',
    why: 'It is wrong, or reads as something it is not',
    how: 'A line that must break a rule says why, in `// oxlint-disable-next-line <rule> -- <reason>`',
    check: [lintRest(), lint(QUIET), lint(QUIET_IN_TESTS, { files: ['**/__tests__/**', '**/*.test.*', '**/*.spec.*'] })],
  },
  {
    id: 'typescript/nothing-unused',
    says: 'Nothing is left behind that nothing uses',
    why: 'Whoever reads it has to work out that it does nothing',
    how: 'Take it out. Git keeps it',
    check: tool('unused'),
  },
  {
    id: 'typescript/no-cycles',
    says: 'No two modules need each other',
    why: 'They are one module, or a third beneath them is missing',
    check: lint({ 'import/no-cycle': 'error' }),
    example: {
      'ring.ts': "import { other } from './ringOther'; // ✗ each needs the other\n\nexport const ring = (): number => other();\n",
      'ringOther.ts': "import { ring } from './ring'; // ✗\n\nexport const other = (): number => ring();\n",
    },
  },
  {
    id: 'typescript/one-layout',
    says: 'Every file is laid out the same',
    why: 'A change then shows what changed, and nobody discusses commas',
    how: 'Run `bun run format`',
    check: tool('format'),
  },
  {
    id: 'typescript/tests-pass',
    says: 'The project still does what its tests say',
    why: 'What worked yesterday is what people rely on today',
    check: tool('test', { slow: true }),
  },
  {
    id: 'typescript/tests-say-what-they-mean',
    says: 'A test has a name, and says what a fake was called with',
    why: 'A test that fails is read by someone who did not write it',
    check: lint({
      'vitest/prefer-called-with': 'error',
      'vitest/prefer-called-times': 'error',
      'vitest/valid-title': ['error', { allowArguments: true }], // A table of cases names its tests from its keys.
    }),
    example: {
      'save.test.ts': [
        "import { expect, it, vi } from 'vitest';",
        '',
        "it('says what it was called with', () => {",
        '  const save = vi.fn<(count: number) => void>();',
        '  save(1);',
        '  expect(save).toHaveBeenCalled(); // ✗ with what, and how often?',
        '  expect(save).toHaveBeenCalledOnce(); // ✗ one way to count, whatever the number',
        '});',
        '',
        "it('', () => { // ✗",
        '  expect(1).toBe(1);',
        '});',
      ].join('\n'),
    },
  },
  {
    id: 'typescript/shared-knows-no-side',
    says: '{shared}/ imports none of the sides that run it',
    why: 'It is code every side runs, so it can depend on none of them',
    how: 'Pass in what it needs, or move it to the side it belongs to',
    check: imports({ files: ['{shared}'], disallow: ['{server}', '{web}', '{mobile}'] }),
    example: { '{shared}/limits.ts': "import { env } from '../server/env'; // ✗\nimport { units } from './units';\n" },
  },
  {
    id: 'typescript/shared-is-shared',
    says: 'What is in {shared}/ is used by two sides or more',
    why: 'What one side uses can change without asking the other',
    how: 'Move it to the side that uses it',
    check: sharedBy({ folder: '{shared}', parts: ['{server}', '{web}', '{mobile}'] }),
    example: {
      '{shared}/limits.ts': 'export const limit = 1;\n',
      '{shared}/colors.ts': "export const red = 'red'; // ✗ only the web uses it\n",
      '{web}/one.ts': "import { limit } from '../shared/limits';\nimport { red } from '../shared/colors';\n",
      '{server}/one.ts': "import { limit } from '../shared/limits';\n",
    },
  },
  {
    id: 'typescript/app-runs-without-tenets',
    says: 'The app never imports Tenets',
    why: 'Tenets watches over the app, which must build and run without it',
    how: '`bunx tenets copy` gives you a helper as code of your own',
    check: imports({ files: ['{server}', '{web}', '{mobile}', '{shared}', '{desktop}'], disallow: ['@aliofye/tenets', 'tenets.config'] }),
    example: {
      '{server}/one.ts': "import { fill } from '@aliofye/tenets/helpers/fill'; // ✗\n",
      'oxfmt.config.ts': "import { FORMAT } from '@aliofye/tenets/format';\n",
    },
  },
];

const tenets: Tenet[] = [
  {
    id: 'typescript/strict-settings',
    says: 'TypeScript is as strict as it can be, by settings the project holds itself',
    why: "A list item that may be missing is then something you handle, and the project's build reads these, so they can't live in Tenets",
    how: 'Run `bunx tenets link`, which turns them on',
    check: { finds: looseSettings },
    example: {
      'tsconfig.json':
        '{ "compilerOptions": { "strict": true, "noImplicitOverride": true, "noFallthroughCasesInSwitch": true, "noImplicitReturns": true } } // ✗ lets a missing item pass\n',
    },
  },
  ...typeTenets,
  ...flowTenets,
  ...projectTenets,
];

export const typescript = (): Pack => ({
  name: 'typescript',
  about: 'Strict types, sound code, tests, and nothing left behind',
  directory: import.meta.dirname,
  // A project can bring its own for any job, under `tools`.
  tools: TOOLS,
  tenets,
});
