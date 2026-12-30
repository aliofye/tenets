import { lint } from '../../checks';
import type { Tenet } from '../../engine/types';

const allOn = (...rules: string[]): Record<string, unknown> => Object.fromEntries(rules.map((rule) => [rule, 'error']));

const formExample = `declare const name: string;
declare const list: string[];
declare const box: { item?: { name: string } };

export const greeting = 'Hello ' + name; // ✗
export const same = { name: name }; // ✗
export const taken = () => {
  const length = list.length; // ✗
  return length;
};
export const big = 1000000; // ✗
export const computed = { ['one']: 1 }; // ✗
export interface Shape { // ✗
  name: string;
}
export type Names = Array<string>; // ✗
export type Task = { (): void }; // ✗
export const typed: number = 1; // ✗
export class Account {
  private owner = name; // ✗ never changes
  constructor(public balance: number) {} // ✗
  show = () => this.owner;
}
export type Store = { save(value: string): void }; // ✗
export const digs = box.item && box.item.name; // ✗
export const has = list.indexOf('one') !== -1; // ✗
export const total = list.reduce((sum, one) => ({ ...sum, [one]: 1 }), {} as Record<string, number>); // ✗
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
    id: 'style/const-only',
    says: 'Bindings are `const`',
    why: 'A name then has one value, wherever you read it',
    how: 'Give a value that changes a new name, or make it with a `map`, a `reduce` or a small function',
    check: lint(allOn('tenets/no-let', 'prefer-const')),
    example: { 'bindings.ts': 'let changes = 1; // ✗\nchanges += 1;\nlet never = 1; // ✗\nexport const uses = [changes, never];\n' },
  },
  {
    id: 'style/arrow-functions',
    says: 'Functions are const arrow functions',
    why: 'There is one kind to read, and none can be used above where it is written',
    check: lint(allOn('tenets/arrow-functions', 'prefer-arrow-callback', 'arrow-body-style')),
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
`,
    },
  },
  {
    id: 'style/plain-flow',
    says: 'Code reads from top to bottom, one question at a time',
    why: 'Each branch you hold in mind is one you can get wrong',
    how: 'Leave early, ask what is true rather than what is not, and give a second question a name',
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
      'unicorn/switch-case-braces': ['error', 'avoid'], // Braces only where a case declares a variable.
    }),
    example: { 'flow.ts': flowExample },
  },
  {
    id: 'style/named-imports',
    says: 'Imports are named, never default, and each says what it takes',
    why: 'A thing then has one name everywhere, and search finds every use',
    check: [
      lint({
        ...allOn('no-duplicate-imports', 'unicorn/prefer-export-from', 'unicorn/prefer-node-protocol', 'import/no-default-export'),
        ...allOn('typescript/consistent-type-imports', 'typescript/consistent-type-exports'),
        'import/no-unassigned-import': ['error', { allow: ['**/*.css'] }], // A stylesheet is imported for what it does.
      }),
      lint({ 'import/no-default-export': 'off' }, { within: ['**/*.config.*'] }), // Tools load these by their default export.
    ],
    example: {
      'imports.ts': `import path from 'path'; // ✗ is it Node's own, or a package?
import { join } from 'node:path';
import { sep } from 'node:path'; // ✗
import { Stats } from 'node:fs'; // ✗ only a type
import { win32 } from 'node:path/win32'; // ✗ passed on below: export it from there
import './side'; // ✗
import { Lines } from './lines'; // ✗

declare const list: string[];

export { win32 };
export { Lines }; // ✗ only a type
export const used = [path, join, sep];
export type Sizes = Stats;
export default list; // ✗
`,
      'side.ts': 'export const side = 1;\n',
      'lines.ts': 'export type Lines = string[];\n',
      'tool.config.ts': 'export default {};\n',
    },
  },
  {
    id: 'style/one-way-to-write-it',
    says: 'Each thing is written in the one form for it, the shortest that says it',
    why: 'Two ways to write a thing make you look for the difference',
    how: 'Most of these are put right by `bunx oxlint --fix`',
    check: lint({
      ...allOn('prefer-template', 'object-shorthand', 'prefer-destructuring', 'no-useless-computed-key', 'unicorn/numeric-separators-style'),
      ...allOn('typescript/prefer-function-type', 'typescript/no-inferrable-types', 'typescript/prefer-readonly', 'typescript/parameter-properties'),
      ...allOn('typescript/prefer-optional-chain', 'typescript/prefer-includes', 'typescript/prefer-reduce-type-parameter', 'unicorn/prefer-regexp-test'),
      'typescript/consistent-type-definitions': ['error', 'type'],
      'typescript/array-type': ['error', { default: 'array' }],
      'typescript/method-signature-style': ['error', 'property'],
    }),
    example: { 'forms.ts': formExample },
  },
];
