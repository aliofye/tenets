import type { Check } from '../engine/types';
import { lines } from './lines';

/** What a comment begins with when it turns off a check of a tool: a linter, TypeScript, a formatter or Stryker. */
const WORDS = String.raw`(?:(?:eslint|oxlint)-disable|@ts-(?:ignore|expect-error|nocheck)\b|(?:deno-lint|biome|prettier|oxfmt)-ignore|Stryker disable\b)`;

/** Such a comment, after code or on a line of its own, and not one that stands in a text. TypeScript reads the last line of a longer comment too. */
const SUPPRESSES = new RegExp(String.raw`^(?:(?:[^'"\x60]|'[^']*'|"[^"]*"|\x60[^\x60]*\x60)*?\/[/*]+\s*${WORDS}|\s*\*\s*@ts-(?:ignore|expect-error)\b)`);

/** Every kind of code, tests too. */
const CODE = ['ts', 'tsx', 'mts', 'cts', 'js', 'jsx', 'mjs', 'cjs'].map((ending) => `**/*.${ending}`);

/** No comment turns a check off. This is no lint rule, since such a comment could turn that off too. */
export const suppressions = ({ ignores = [] }: { ignores?: string[] } = {}): Check =>
  lines({ files: CODE, inTexts: true, pattern: (source) => source.split('\n').flatMap((line, index) => (SUPPRESSES.test(line) ? [index + 1] : [])), ignores });
