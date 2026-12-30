import type { Door, Retired } from '../../../core/types';
import { isModule } from './imports';
import { isInOneOf } from './places';

type Read = (file: string) => string;

/**
 * The source without its comments, which may name anything as an example, each line kept where it was: a block comment
 * that starts a line becomes blank lines, and a `//` comment is cut off, unless it is part of a URL in a string.
 */
export const withoutComments = (source: string): string =>
  source.replace(/^\s*\/\*[\s\S]*?\*\//gm, (comment) => comment.replace(/[^\n]/g, '')).replace(/(^|[^:'"`\\])\/\/.*$/gm, '$1');

const linesWith = (file: string, text: string, ...words: (RegExp | undefined)[]): string[] =>
  text.split('\n').flatMap((line, index) => (words.some((word) => word?.test(line)) ? [`${file}:${index + 1}: ${line.trim()}`] : []));

/** Each line of code, or of a prompt, that names what is behind a door it doesn't go through. */
export const doorWords = (doors: Door[], files: { code: string[]; prompts: string[] }, read: Read): string[] =>
  doors.flatMap(({ to, words, promptWords, from, spokenIn = [], why }) => {
    if (!words && !promptWords) return [];
    const inside = [...(to === undefined ? [] : [to]), ...from, ...spokenIn];
    const outside = (file: string) => !isInOneOf(inside, file);
    return [
      ...files.code.filter((file) => isModule(file) && outside(file)).flatMap((file) => linesWith(file, withoutComments(read(file)), words)),
      ...files.prompts.filter(outside).flatMap((file) => linesWith(file, read(file), words, promptWords)),
    ].map((found) => `${found}\n  ${why}`);
  });

/** Each line that still speaks of something the project no longer has. */
export const retiredWords = (retired: Retired[], files: string[], read: Read): string[] =>
  retired.flatMap(({ words, now, spokenIn = [] }) =>
    files
      .filter((file) => !isInOneOf(spokenIn, file))
      .flatMap((file) => linesWith(file, read(file), words))
      .map((found) => `${found}\n  now: ${now}`),
  );
