import { imports, lint, lintRest, strictTypes, TESTS, tool } from '../../checks';
import type { Pack, Tenet } from '../../engine/types';
import { TOOLS } from '../../tools';
import { flowTenets } from './flowTenets';
import { typeTenets } from './typeTenets';

/** What the linter would say by itself, and here says nothing of, each for its reason. */
const QUIET = {
  // Awaiting one at a time is a choice: ordered writes, polling, commands that share a folder.
  'no-await-in-loop': 'off',
  // Copying in a map callback is how code avoids mutating; the lists are small.
  'oxc/no-map-spread': 'off',
  // A leading _ marks an unused parameter, and build tools name globals this way.
  'no-underscore-dangle': 'off',
  // vi.fn() takes its type from where it's passed; spelling it out adds nothing.
  'vitest/require-mock-type-parameters': 'off',
  // A callback often has to return a promise, and `async` is the plain way to write one.
  'require-await': 'off',
  // As require-await.
  'typescript/require-await': 'off',
  // A stylesheet or a polyfill is imported for its effect, and has no other way in.
  'import/no-unassigned-import': 'off',
  // Express passes on a rejection by itself since version 5.
  'oxc/no-async-endpoint-handlers': 'off',
  // A table of cases names its tests from its keys.
  'vitest/valid-title': ['error', { allowArguments: true }],
  // TypeScript's noImplicitReturns checks this, and an effect returns its cleanup on some paths only.
  'typescript/consistent-return': 'off',
};
/** Generator fakes needn't yield, helpers sit beside the cases that use them, and `expect(mail.send)` hands over a method without calling it. */
const QUIET_IN_TESTS = {
  'require-yield': 'off',
  'typescript/unbound-method': 'off',
  'typescript/no-unsafe-type-assertion': 'off',
  'unicorn/consistent-function-scoping': 'off',
};
/** React's own guide keeps what a component does on an event inside it. */
const QUIET_IN_COMPONENTS = { 'unicorn/consistent-function-scoping': 'off' };

const projectTenets: Tenet[] = [
  {
    id: 'typescript/recommended-rules',
    says: "Code passes the linter's `correctness`, `suspicious` and `perf` rules",
    why: 'What they find is wrong, or likely to be',
    how: 'A line that must break a rule says why, in `// eslint-disable-next-line <rule> -- <reason>`',
    source: { name: 'Bun, Lint: Turn on a group of rules', url: 'https://bun.com/docs/lint#turn-on-a-group-of-rules' },
    check: [lintRest(), lint(QUIET), lint(QUIET_IN_TESTS, { files: TESTS }), lint(QUIET_IN_COMPONENTS, { files: ['**/*.tsx', '**/*.jsx'] })],
  },
  {
    id: 'typescript/no-unused-code',
    says: 'No unused file, export or dependency',
    why: 'Whoever reads it has to work out that it does nothing, and it slows down every build and update',
    how: 'Delete it. Git keeps it',
    source: { name: 'Knip, Why use Knip', url: 'https://knip.dev/explanations/why-use-knip' },
    check: tool('unused'),
  },
  {
    id: 'typescript/no-import-cycles',
    says: 'No import cycles',
    why: 'Modules that need each other are one module, or a third beneath them is missing, and which loads first decides what is undefined',
    source: { name: 'eslint-plugin-import, no-cycle', url: 'https://github.com/import-js/eslint-plugin-import/blob/main/docs/rules/no-cycle.md' },
    check: lint({ 'import/no-cycle': 'error' }),
    example: {
      'ring.ts': "import { other } from './ringOther'; // ✗ each needs the other\n\nexport const ring = (): number => other();\n",
      'ringOther.ts': "import { ring } from './ring'; // ✗\n\nexport const other = (): number => ring();\n",
    },
  },
  {
    id: 'typescript/formatter',
    says: 'A formatter lays out every file',
    why: 'A change then shows what changed, and nobody discusses commas',
    how: 'Run `bunx tenets format`',
    source: { name: 'Prettier, Why Prettier', url: 'https://prettier.io/docs/why-prettier' },
    check: tool('format'),
  },
  {
    id: 'typescript/tests-pass',
    says: 'The tests pass',
    why: 'What worked yesterday is what people rely on today',
    source: { name: 'Fowler, Self Testing Code', url: 'https://martinfowler.com/bliki/SelfTestingCode.html' },
    check: tool('test', { slow: true }),
  },
  {
    id: 'typescript/app-runs-without-tenets',
    opinionated: true,
    says: 'The app never imports Tenets',
    why: 'Tenets watches over the app, which must build and run without it',
    how: '`bunx tenets copy` gives you a helper as code of your own',
    check: imports({ ignores: ['tenets.config.ts', '**/scripts'], disallow: ['@aliofye/tenets', 'tenets.config'] }),
    example: {
      'src/one.ts': "import { fill } from '@aliofye/tenets/helpers/fill'; // ✗\n",
      'tenets.config.ts': "import { defineTenets } from '@aliofye/tenets';\n",
    },
  },
];

const tenets: Tenet[] = [
  {
    id: 'typescript/strict',
    says: 'The types hold with `strict`, `noUncheckedIndexedAccess`, `noImplicitReturns`, `noImplicitOverride` and `noFallthroughCasesInSwitch`',
    why: 'A list item that may be missing is then something you handle, and a branch that returns nothing is an error',
    how: 'The check turns them on by itself, whatever tsconfig.json says. Turn them on there too, and the editor shows the same as you type',
    source: { name: 'TypeScript, TSConfig Reference', url: 'https://www.typescriptlang.org/tsconfig/#strict' },
    check: strictTypes(),
    example: {
      'tsconfig.json': '{ "compilerOptions": { "strict": true, "target": "ES2023", "module": "Preserve", "types": [], "noEmit": true } }\n',
      'first.ts': 'export const first = (names: string[]): string => names[0]; // ✗\n',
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
