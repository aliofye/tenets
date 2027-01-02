import { lint } from '../../checks';
import type { Tenet } from '../../engine/types';
import { allOn } from '../sources';

/** Rules that name what JavaScript has for a thing people write out by hand. */
const ARRAYS = [
  'unicorn/prefer-array-flat',
  'unicorn/prefer-negative-index',
  'typescript/prefer-find',
  'unicorn/prefer-spread',
  'unicorn/prefer-array-index-of',
  'unicorn/no-unnecessary-array-flat-depth',
  'unicorn/no-unnecessary-array-splice-count',
  'unicorn/no-unnecessary-slice-end',
  'unicorn/no-length-as-slice-end',
  'unicorn/no-useless-collection-argument',
];
const PAGES = [
  'unicorn/prefer-dom-node-remove',
  'unicorn/prefer-dom-node-text-content',
  'unicorn/prefer-modern-dom-apis',
  'unicorn/prefer-blob-reading-methods',
];
const TEXTS = [
  'unicorn/text-encoding-identifier-case',
  'unicorn/prefer-string-slice',
  'unicorn/prefer-string-trim-start-end',
  'unicorn/prefer-response-static-json',
];
const NUMBERS = [
  'unicorn/prefer-number-properties',
  'unicorn/prefer-math-min-max',
  'unicorn/prefer-modern-math-apis',
  'unicorn/prefer-date-now',
  'unicorn/no-zero-fractions',
  'prefer-exponentiation-operator',
];
const OBJECTS = ['prefer-object-spread', 'unicorn/prefer-object-from-entries', 'unicorn/new-for-builtins', 'unicorn/prefer-reflect-apply'];
const QUESTIONS = [
  'unicorn/no-instanceof-array',
  'unicorn/no-typeof-undefined',
  'unicorn/prefer-logical-operator-over-ternary',
  'logical-assignment-operators',
  'unicorn/prefer-native-coercion-functions',
  'unicorn/prefer-import-meta-properties',
];
const ALL = [
  ...ARRAYS,
  ...TEXTS,
  ...NUMBERS,
  ...OBJECTS,
  ...QUESTIONS,
  ...PAGES,
  'unicorn/prefer-optional-catch-binding',
  'unicorn/no-useless-error-capture-stack-trace',
];

const example = `import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

declare const list: string[];
declare const text: string;
declare const count: number;
declare const order: { name?: string; total: number };
declare const page: { item: HTMLElement };

export const last = list[list.length - 1]; // ✗
export const at = list.findIndex((one) => one === text); // ✗
export const level = [list].flat(1); // ✗
export const rest = list.slice(1, list.length); // ✗
export const tail = list.slice(1, Infinity); // ✗
export const cut = () => list.splice(1, list.length); // ✗
export const none = new Set([]); // ✗
export const answer = () => new Response(JSON.stringify(order)); // ✗
export const applied = (run: () => void) => run.apply(null, []); // ✗
export const flat = [list].reduce((all, one) => all.concat(one), []); // ✗
export const head = list.slice(0, list.length - 1); // ✗
export const first = list.filter((one) => one === text)[0]; // ✗
export const start = text.substring(0, 2); // ✗
export const spaced = text.replace(/-/g, ' '); // ✗
export const trimmed = text.trimLeft(); // ✗
export const parsed = parseInt(text, 10); // ✗
export const capped = count > 100 ? 100 : count; // ✗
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
  item.parentNode?.removeChild(item); // ✗
  item.innerText = 'one'; // ✗
  page.item.insertBefore(item, page.item.firstChild); // right: nothing else says it
  page.item.insertAdjacentElement('afterend', item); // ✗
};
export const many = BigInt(1); // ✗
export const copied = Array.from(list); // ✗
export const filled = list.filter((one) => Boolean(one)); // ✗
export const bytes = new TextDecoder('UTF-8'); // ✗
export const here = dirname(fileURLToPath(import.meta.url)); // ✗
export const reads = (file: Blob, reader: FileReader) => {
  reader.readAsText(file); // ✗
};
export class LostError extends Error {
  constructor() {
    super('Lost');
    Error.captureStackTrace(this, LostError); // ✗
  }
}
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
  check: [
    lint(allOn(...ALL)),
    lint(allOn('unicorn/prefer-bigint-literals'), { lib: 2020 }),
    // What TypeScript knows only from that year on.
    lint(allOn('unicorn/prefer-string-replace-all'), { lib: 2021 }),
    lint(allOn('unicorn/prefer-at', 'prefer-object-has-own'), { lib: 2022 }),
  ],
  example: { 'byHand.ts': example },
};
