import { lint } from '../../checks';
import type { Tenet } from '../../engine/types';

/** Rules that name what JavaScript has for a thing people write out by hand. */
const ARRAYS = ['unicorn/prefer-at', 'unicorn/prefer-array-some', 'unicorn/prefer-array-flat', 'unicorn/prefer-negative-index', 'typescript/prefer-find'];
const TEXTS = ['unicorn/prefer-string-slice', 'unicorn/prefer-string-replace-all', 'unicorn/prefer-string-trim-start-end'];
const NUMBERS = [
  'unicorn/prefer-number-properties',
  'unicorn/prefer-math-min-max',
  'unicorn/prefer-math-trunc',
  'unicorn/prefer-modern-math-apis',
  'unicorn/prefer-date-now',
  'unicorn/no-zero-fractions',
  'prefer-exponentiation-operator',
];
const OBJECTS = ['prefer-object-has-own', 'prefer-object-spread', 'unicorn/prefer-object-from-entries', 'unicorn/new-for-builtins', 'unicorn/throw-new-error'];
const QUESTIONS = [
  'unicorn/no-instanceof-array',
  'unicorn/no-typeof-undefined',
  'unicorn/prefer-logical-operator-over-ternary',
  'logical-assignment-operators',
];
const PAGES = ['unicorn/prefer-dom-node-append', 'unicorn/prefer-dom-node-remove'];
const ALL = [...ARRAYS, ...TEXTS, ...NUMBERS, ...OBJECTS, ...QUESTIONS, ...PAGES, 'unicorn/prefer-optional-catch-binding'];

const example = `declare const list: string[];
declare const text: string;
declare const count: number;
declare const order: { name?: string; total: number };
declare const page: { item: HTMLElement };

export const last = list[list.length - 1]; // ✗
export const isIn = list.filter((one) => one === text).length > 0; // ✗
export const flat = [list].reduce((all, one) => all.concat(one), []); // ✗
export const head = list.slice(0, list.length - 1); // ✗
export const first = list.filter((one) => one === text)[0]; // ✗
export const start = text.substring(0, 2); // ✗
export const spaced = text.replace(/-/g, ' '); // ✗
export const trimmed = text.trimLeft(); // ✗
export const parsed = parseInt(text, 10); // ✗
export const capped = count > 100 ? 100 : count; // ✗
export const whole = count | 0; // ✗
export const size = Math.sqrt(count ** 2 + order.total ** 2); // ✗
export const now = new Date().getTime(); // ✗
export const rate = 1.0; // ✗
export const square = Math.pow(count, 2); // ✗
export const has = Object.prototype.hasOwnProperty.call(order, 'name'); // ✗
export const copy = Object.assign({}, order); // ✗
export const sizes = list.reduce<Record<string, number>>((all, one) => ({ ...all, [one]: one.length }), {}); // ✗
export const known = Map; // right: it is only named
export const seen = Array(3); // ✗
export const fails = () => {
  throw Error('no'); // ✗
};
export const isList = (value: unknown) => value instanceof Array; // ✗
export const isGone = typeof order.name === 'undefined'; // ✗
export const named = text ? text : 'nobody'; // ✗
export const fill = () => {
  order.name = order.name ?? 'nobody'; // ✗
};
export const show = (item: HTMLElement) => {
  page.item.appendChild(item); // ✗
  item.parentNode?.removeChild(item); // ✗
};
export const isJson = () => {
  try {
    JSON.parse(text);
    return true;
  } catch (error) { // ✗
    throw new SyntaxError('Not JSON');
  }
};
`;

export const builtIns: Tenet = {
  id: 'style/prefer-built-ins',
  says: 'What JavaScript has a word for is not written out by hand',
  why: 'The word says what is meant, and what is written out has to be worked out, and can be one off',
  how: 'For example `list.at(-1)`, `text.replaceAll(…)`, `Number.parseInt`, `Math.min`, `{ ...order }`. Most are put right by `bun lint --fix -c node_modules/.tenets/lint.json`',
  check: lint(Object.fromEntries(ALL.map((rule) => [rule, 'error']))),
  example: { 'byHand.ts': example },
};
