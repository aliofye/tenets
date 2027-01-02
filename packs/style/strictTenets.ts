import { lint } from '../../checks';
import type { Tenet } from '../../engine/types';
import { allOn, eslint } from '../sources';

const curlyExample = `declare const count: number;
declare const step: () => void;

export const steps = () => {
  if (count > 1) step(); // ✗
  if (count > 2) {
    step();
  }
};
`;

// A comment that a tool reads has to be right where it is, as `@vite-ignore` in an `import()`.
const TO_A_TOOL = String.raw`^\*?\s*(?:[@#]__\w+__|@vite-ignore|@type\b|@ts-|(?:webpack|turbopack)\w*:|(?:c8|v8|istanbul) ignore)`;

const commentsExample = `export const first = 1; // ✗ beside the code
export const third = /* @__PURE__ */ Symbol('third');
// Above the line it is about.
export const second = 2;
// TODO ✗ say what it is for
export const fourth = 4;
`;

const explicitExample = `declare const list: string[];
declare const page: HTMLElement;
declare const tell: () => void;

export enum Size { // right: only its members are unclear
  Small, // ✗ is 0
  Large = 1,
}
export const whole = Number.parseInt('12'); // ✗
export const joined = list.join(); // ✗
export const price = (1.5).toFixed(); // ✗
export const soon = () => setTimeout(tell); // ✗
export const key = Symbol(); // ✗
export const fails = () => {
  throw new Error(); // ✗
};
export class LostError extends Error {
  constructor() { // ✗ does not say its name
    super('Lost');
  }
}
export const deep = [[list]].flat(7); // ✗
const at = list.indexOf('one');
export const isIn = at >= 0; // ✗
export const isOne = (value: string) => 'one' === value; // ✗
export const label = ({ name }: { name: string } = { name: 'one' }) => name; // ✗
export const named = (name = 'one', size: number) => name + String(size); // ✗
export const checked = (value: unknown) => {
  if (typeof value !== 'string') {
    throw new Error('It is no text'); // ✗
  }
  return value;
};
export const third = ([, , last]: string[]) => last; // ✗
export const reads = async (get: () => Promise<Response>) => (await get()).status; // ✗
export const waits = async () => new Promise<void>((done) => { // ✗
  setTimeout(done, 1);
});
export const adds = (size: { at: number }) => {
  size.at++; // ✗
};
export const marks = () => {
  page.setAttribute('data-size', 'one'); // ✗
  return document.getElementById('one'); // ✗
};
export const filled = () => {
  const made: string[] = [];
  made.push('one'); // ✗
  return made;
};
export const grown = (made: string[]) => {
  made.push('one');
  made.push('two'); // ✗
};
export const same = (value: number) => {
  if (value > 1) { // ✗ both end the same
    page.hidden = true;
    tell();
  } else {
    page.hidden = false;
    tell();
  }
};
export const pair = () => {
  const one = 1, two = 2; // ✗
  return [one, two];
};
export const maybe = [...(isIn ? [1] : '')]; // ✗
export const worker = new URL('./worker.ts', import.meta.url); // ✗
`;

const classExample = `interface Shape { // ✗ there are two classes in here
  add: (size: number) => void;
}

export class Box { // right
  #size = 1;
  colour: string;
  get kind() { // ✗
    return 'box';
  }
  set size(value: number) { // ✗ nobody can read it
    this.#size = value;
  }
  get width(): number { // ✗ far from its setter
    return this.#size;
  }
  grow(): Box { // ✗ a class made of it answers with itself
    this.#size += 1;
    return this;
  }
  set width(value: number) {
    this.#size = value;
  }
  hello() { // ✗ needs no Box
    return 'hello';
  }
  constructor() {
    this.colour = 'red'; // ✗
  }
  both() {
    const self = this; // ✗
    return self.#size;
  }
}
export class Second implements Shape {
  add() {
    // Nothing to do: it has one size.
  }
}
export interface Reads {
  read: (name: string) => string;
  write(name: string): void; // ✗ far from the other
  size: number;
  write(name: string, at: string[], isNew: boolean): void;
}
export interface Finds {
  find(name: string): string;
  find(name: string, at: number): string; // ✗ one with an \`at?\`
}
`;

const regexExample = `declare const text: string;

export const key = /(\\w+): one/.test(text); // ✗
export const spaces = /one   two/.test(text); // ✗
export const equals = /=one/.test(text); // ✗ looks like a division
export const made = new RegExp('one'); // ✗
export const found = text.match(/one/); // ✗
export const red = '\\x1B[31m'; // ✗
export const dash = '\\u00ad'; // ✗
`;

const EXPLICIT = [
  'typescript/prefer-enum-initializers',
  'default-param-last',
  'no-plusplus',
  'one-var',
  'radix',
  'symbol-description',
  'yoda',
  'promise/param-names',
  'oxc/branches-sharing-code',
  'unicorn/consistent-empty-array-spread',
  'unicorn/consistent-existence-index-check',
  'unicorn/custom-error-definition',
  'unicorn/error-message',
  'unicorn/explicit-timer-delay',
  'unicorn/no-await-expression-member',
  'unicorn/no-immediate-mutation',
  'unicorn/no-magic-array-flat-depth',
  'unicorn/no-object-as-default-parameter',
  'unicorn/no-unreadable-array-destructuring',
  'unicorn/prefer-dom-node-dataset',
  'unicorn/prefer-query-selector',
  'unicorn/prefer-single-call',
  'unicorn/prefer-type-error',
  'unicorn/relative-url-style',
  'unicorn/require-array-join-separator',
  'unicorn/require-number-to-fixed-digits-argument',
];

/** What leaves whoever reads it nothing to work out. */
export const strictTenets: Tenet[] = [
  {
    id: 'style/curly',
    says: 'What an `if` or a loop runs is in braces',
    why: 'A second line added to one without them runs always, and nothing says so',
    source: eslint('curly'),
    check: lint({ curly: 'error' }),
    example: { 'braces.ts': curlyExample },
  },
  {
    id: 'style/no-inline-comments',
    says: 'A comment is on a line of its own, and none is a TODO',
    why: 'Beside the code it is cut off or missed, and a TODO in the code is on no list anyone works through',
    how: 'Put it above the line it is about. What is left to do goes where the work is kept',
    source: [eslint('no-inline-comments'), eslint('no-warning-comments')],
    check: lint({ 'no-inline-comments': ['error', { ignorePattern: TO_A_TOOL }], 'no-warning-comments': 'error' }),
    example: { 'comments.ts': commentsExample },
  },
  {
    id: 'style/explicit-over-implicit',
    says: 'What the code does is written in it, and not left to a default or a trick',
    why: 'Whoever reads it has otherwise to know the rule by heart, or to look it up',
    how: "For example `parts.join(',')`, `Number.parseInt(text, 10)`, an enum whose members have values, and an error that says what went wrong",
    opinionated: true,
    check: lint({ ...allOn(...EXPLICIT), 'one-var': ['error', 'never'] }),
    example: { 'explicit.ts': explicitExample },
  },
  {
    id: 'style/consistent-classes',
    says: 'A class is in a file of its own, and every method in it needs it',
    why: 'You then know where to look, and what a method can change',
    how: 'A method that reads no `this` is a function beside the class. What reads and what sets one thing stand together',
    source: [eslint('max-classes-per-file'), eslint('class-methods-use-this')],
    check: lint({
      ...allOn('max-classes-per-file', 'unicorn/prefer-class-fields', 'accessor-pairs', 'grouped-accessor-pairs', 'unicorn/no-this-assignment'),
      ...allOn('typescript/class-literal-property-style', 'typescript/prefer-return-this-type'),
      ...allOn('typescript/adjacent-overload-signatures', 'typescript/unified-signatures'),
      // What an interface or a base class asks for has to be there, whether it needs the class or not.
      'class-methods-use-this': ['error', { ignoreOverrideMethods: true, ignoreClassesWithImplements: 'all' }],
    }),
    example: { 'classes.ts': classExample },
  },
  {
    id: 'style/readable-regex',
    says: 'A regular expression is a literal, and names what it takes out',
    why: 'It is hard enough to read, and a group that has a name says what it is for',
    how: 'Write `(?<year>\\d+)`, or `(?:…)` for a group nothing reads',
    source: eslint('prefer-named-capture-group'),
    check: lint({
      ...allOn('prefer-named-capture-group', 'no-regex-spaces', 'no-div-regex', 'prefer-regex-literals', 'typescript/prefer-regexp-exec'),
      ...allOn('unicorn/no-hex-escape', 'unicorn/escape-case'),
    }),
    example: { 'regex.ts': regexExample },
  },
];
