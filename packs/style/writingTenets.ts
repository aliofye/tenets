import { lint } from '../../checks';
import type { Tenet } from '../../engine/types';
import { allOn, eslint, typescriptEslint } from '../sources';

const formExample = `import assert from 'node:assert';

declare const name: string;
declare const list: string[];
declare const box: { item?: { name: string } };
declare const counts: Record<string, number>;
declare const step: (...sizes: number[]) => number;

export const greeting = 'Hello ' + name; // ✗
export const same = { name: name }; // ✗
export const taken = () => {
  const length = list.length; // ✗
  return length;
};
export const big = 1000000; // ✗
export const computed = { ['one']: 1 }; // ✗
export type Shape = { // ✗
  name: string;
};
export type Names = Array<string>; // ✗
export type Task = { (): void }; // ✗
export const typed: number = 1; // ✗
export class Account {
  private owner = name; // ✗ never changes
  constructor(public balance: number) {} // ✗
  show = () => this.owner;
}
export const caught = () => {
  try {
    return JSON.parse(name) as unknown;
  } catch (problem) { // ✗ an error is called one
    throw new Error('Not JSON', { cause: problem });
  }
};
export const digs = box.item && box.item.name; // ✗
export const has = list.indexOf('one') !== -1; // ✗
export const total = list.reduce((sum, one) => ({ ...sum, [one]: 1 }), {} as Record<string, number>); // ✗
export const cast = <number>JSON.parse(name); // ✗
export const sizes: Map<string, number> = new Map(); // ✗
export type Counts = { [name: string]: number }; // ✗
export const fills = (made: { one: number; two: number }) => {
  made.two = made.two + 1; // ✗
};
export const two = () => {
  step(1), step(2); // ✗
};
export const kind = (made: { __proto__: unknown }) => made.__proto__; // ✗
export const most = (sizes: number[]) => step.apply(undefined, sizes); // ✗
export const copy = new Date(new Date(1).getTime()); // ✗
export const part = [].slice.call(list); // ✗
export const object = new Object(); // ✗
export const binary = Number.parseInt('101', 2); // ✗
export const answers = async () => Promise.resolve(1); // ✗
export const dots = counts['one']; // ✗
export const picks = (value: number) => {
  switch (value) {
    default: // ✗ comes last
      return 2;
    case 1:
      return 1;
  }
};
export namespace Sizes {
  export type One = 1;
  export const one: Sizes.One = 1; // ✗
}
export const sure = () => {
  assert(list.length > 0); // ✗ say assert.ok
};
export const inner = (() => (list.length > 1 ? 1 : 2))(); // ✗
export const price = \`$\\{1}\`; // ✗
export const loads = async () => import('node:fs', {}); // ✗
export const blocks = () => {
  { // ✗
    step(1);
  }
};
export const shows = (item: HTMLElement, isOpen: boolean) => {
  if (isOpen) { // ✗
    item.classList.add('open');
  } else {
    item.classList.remove('open');
  }
};
export const sets = (made: { one: number }) => (made.one = 1); // ✗
export const matches = (value: string) => (value.match(/one/) ? 1 : 0); // ✗
`;

const flowExample = `declare const count: number;
declare const list: string[];
declare const step: (value?: unknown) => number;

export const nestedChoice = count > 1 ? (count > 2 ? 'many' : 'two') : 'one'; // ✗
export const needlessElse = () => {
  if (count > 1) return 1; else return 2; // ✗
};
export const lonelyIf = () => {
  if (count > 1) {
    step(1);
  } else {
    if (count > 0) { // ✗
      step(2);
    }
  }
};
export const backwards = count !== 1 ? 'some' : 'one'; // ✗
export const endsTwice = () => {
  step(1);
  return; // ✗
};
export const saysTwice = (value: number) => {
  switch (value) {
    case 1: // ✗ falls to the default anyway
    default:
      return step(value);
  }
};
export class Tools { // ✗
  static one = () => 1;
}
export const loops = () => {
  list.forEach((one) => step(one)); // ✗
};
export const braces = (value: number) => {
  switch (value) {
    case 1: { // ✗
      return 'one';
    }
    default:
      return 'more';
  }
};
export const joined = (): string => {
  const parts: string[] = [];
  for (let at = 0; at < list.length; at++) { // ✗
    parts.push(list[at] ?? '');
  }
  return parts.join('');
};
`;

/** One way to write each thing. */
export const writingTenets: Tenet[] = [
  {
    id: 'style/no-let',
    says: 'Every variable is `const`',
    why: 'A name then has one value, wherever you read it',
    how: 'Give a value that changes a new name, or make it with a `map`, a `reduce` or a small function',
    check: lint(allOn('tenets/no-let')),
    example: { 'bindings.ts': 'let changes = 1; // ✗\nchanges += 1;\nlet never = 1; // ✗\nexport const uses = [changes, never];\n' },
  },
  {
    id: 'style/arrow-functions',
    says: 'Functions are const arrow functions',
    why: 'There is one kind to read',
    how: 'One that reads `this` or is a generator is `const name = function …`. One with overloads stays as it is',
    source: [eslint('func-style'), eslint('prefer-arrow-callback')],
    check: lint({
      ...allOn('prefer-arrow-callback', 'arrow-body-style', 'prefer-rest-params'),
      'func-style': ['error', 'expression'],
      'func-names': ['error', 'as-needed'],
    }),
    example: {
      'arrows.ts': `declare const list: string[];

export function declared() { // ✗
  return 1;
}
export const passed = list.map(function (one) { // ✗
  return one.length;
});
export const answers = () => { // ✗
  return 1;
};
export const counts = function () {
  return arguments[0] as unknown; // ✗
};
export const handed = [
  function () { // ✗ has no name
    return new.target;
  },
];
`,
    },
  },
  {
    id: 'style/early-return',
    says: 'Return early, and nest no ternary',
    why: 'Each branch you hold in mind is one you can get wrong',
    how: 'Ask what is true rather than what is not, and give a second question a name',
    check: lint({
      ...allOn(
        'no-nested-ternary',
        'no-else-return',
        'no-lonely-if',
        'no-negated-condition',
        'no-useless-return',
        'unicorn/no-useless-switch-case',
        'unicorn/no-static-only-class',
        'unicorn/no-array-for-each',
        'typescript/prefer-for-of',
      ),
      // Braces only where a case declares a variable.
      'unicorn/switch-case-braces': ['error', 'avoid'],
    }),
    example: { 'flow.ts': flowExample },
  },
  {
    id: 'style/no-default-export',
    says: 'Exports are named, never default, and a type is imported with `import type`',
    why: 'A thing then has one name everywhere, and search finds every use',
    how: 'Where a framework needs a default export, as Expo Router does for a route, add its folder to `ignores`',
    source: [
      { name: 'Google TypeScript Style Guide, Exports', url: 'https://google.github.io/styleguide/tsguide.html#exports' },
      typescriptEslint('consistent-type-imports'),
    ],
    check: [
      lint({
        'no-duplicate-imports': ['error', { allowSeparateTypeImports: true }],
        'import/consistent-type-specifier-style': ['error', 'prefer-top-level'],
        'unicorn/import-style': ['error', { extendDefaultStyles: false, styles: { path: { named: true }, 'node:path': { named: true } } }],
        ...allOn('import/first', 'import/no-named-default', 'import/newline-after-import', 'unicorn/no-anonymous-default-export'),
        ...allOn('unicorn/prefer-export-from', 'unicorn/prefer-node-protocol', 'import/no-default-export'),
        ...allOn('typescript/consistent-type-imports', 'typescript/consistent-type-exports', 'typescript/no-import-type-side-effects'),
        // A stylesheet is imported for what it does.
        'import/no-unassigned-import': ['error', { allow: ['**/*.css'] }],
      }),
      // Tools load these by their default export.
      lint({ 'import/no-default-export': 'off' }, { files: ['**/*.config.*'] }),
    ],
    example: {
      'imports.ts': `import path from 'path'; // ✗ is it Node's own, or a package?
import { join } from 'node:path';
import { sep } from 'node:path'; // ✗
import { Stats } from 'node:fs'; // ✗ only a type
import { win32 } from 'node:path/win32'; // ✗ passed on below: export it from there
import './side'; // ✗
import { Lines } from './lines'; // ✗
import { type Words } from './words'; // ✗ still loads the file
import { default as tool } from './tool.config'; // ✗ and an empty line comes after
declare const list: string[];

export { win32 };
export { Lines }; // ✗ only a type
export const used = [path, join, sep, tool];
export type Sizes = Stats;
export type Said = Words[];
export default list; // ✗
import { side } from './side'; // ✗ comes first
export const sides = [side];
`,
      'side.ts': 'export const side = 1;\n',
      'unnamed.ts': 'export default () => 1; // ✗\n',
      'lines.ts': 'export type Lines = string[];\n',
      'words.ts': 'export type Words = string[];\n',
      'tool.config.ts': 'export default {};\n',
    },
  },
  {
    id: 'style/consistent-syntax',
    says: 'Where there are two ways to write a thing, one is used',
    why: 'Two ways to write a thing make you look for the difference',
    how: 'Most of these are put right by `bun lint --fix -c node_modules/.tenets/lint.json`',
    check: lint({
      ...allOn('prefer-template', 'object-shorthand', 'prefer-destructuring', 'no-useless-computed-key', 'unicorn/numeric-separators-style'),
      ...allOn('typescript/prefer-function-type', 'typescript/no-inferrable-types', 'typescript/prefer-readonly', 'typescript/parameter-properties'),
      ...allOn(
        'typescript/prefer-optional-chain',
        'typescript/prefer-includes',
        'typescript/prefer-reduce-type-parameter',
        'unicorn/prefer-regexp-test',
        'unicorn/catch-error-name',
        'typescript/consistent-type-assertions',
        'typescript/consistent-generic-constructors',
        'typescript/consistent-indexed-object-style',
        'operator-assignment',
      ),
      ...allOn('no-sequences', 'no-proto', 'prefer-spread', 'no-object-constructor', 'prefer-numeric-literals', 'default-case-last', 'no-lone-blocks'),
      ...allOn('typescript/dot-notation', 'typescript/consistent-type-definitions', 'unicorn/prefer-prototype-methods', 'unicorn/consistent-date-clone'),
      ...allOn('unicorn/no-useless-promise-resolve-reject', 'unicorn/prefer-classlist-toggle', 'typescript/no-unnecessary-qualifier'),
      ...allOn('unicorn/consistent-assert', 'unicorn/no-unreadable-iife', 'unicorn/consistent-template-literal-escape', 'unicorn/require-module-attributes'),
      'no-return-assign': ['error', 'always'],
      'typescript/array-type': ['error', { default: 'array' }],
    }),
    example: { 'forms.ts': formExample },
  },
  {
    id: 'style/no-shadow',
    says: 'A name means one thing: none is shadowed, and no parameter is reassigned',
    why: 'Whoever reads the line has otherwise to work out which one, and when',
    how: 'Give the new value a name of its own',
    source: [typescriptEslint('no-shadow'), eslint('no-param-reassign')],
    check: lint(allOn('no-shadow', 'no-param-reassign')),
    example: {
      'names.ts': `declare const step: (value: unknown) => number;

export const changesInput = (value: number) => {
  value = 2; // ✗
  return step(value);
};

export const hides = () => {
  const step = 1; // ✗ the one above, by the same name
  return step;
};
`,
    },
  },
];
