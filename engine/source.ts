/** The source without its comments, which may name anything as an example, each line kept where it was. */
export const withoutComments = (source: string): string =>
  source.replaceAll(/^\s*\/\*[\s\S]*?\*\//gm, (comment) => comment.replaceAll(/[^\n]/g, '')).replaceAll(/(?<before>^|[^:'"`\\])\/\/.*$/gm, '$<before>');

/**
 * A comment with a line of its own, or a text that begins and ends on one line. Only what is surely one of them: a quote in a
 * pattern or in the words of a page opens no text, and what a template puts in is code.
 */
const QUOTED = /^[ \t]*\/\/.*|(?<=^|[\s(=,:[{+?|&!])(?:'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"|`(?:\\.|\$(?!\{)|[^`\\$\n])*`)/gm;

/** What tells whether a place in the source is in a comment or a text, which may show code as an example. */
export const quotedIn = (source: string): ((index: number) => boolean) => {
  const spans = [...source.matchAll(QUOTED)].map(({ index, 0: text }) => ({ from: index, to: index + text.length }));
  return (index) => spans.some(({ from, to }) => index > from && index < to);
};

/** A pattern that keeps no place between two tries, as one with the `g` or `y` flag does. */
export const withoutPlace = (pattern: RegExp): RegExp => new RegExp(pattern, pattern.flags.replaceAll(/[gy]/g, ''));

/** The line, counted from 1, that a place in a text is on. */
export const lineAt = (source: string, index: number): number => source.slice(0, index).split('\n').length;

/** Settings written as JSON with comments and trailing commas, as TypeScript and most tools allow. */
export const parseLoose = (text: string): unknown =>
  JSON.parse(
    text
      .replaceAll(/(?<words>"(?:\\.|[^"\\])*")|\/\/[^\n]*|\/\*[\s\S]*?\*\//g, (_, words?: string) => words ?? '')
      .replaceAll(/(?<words>"(?:\\.|[^"\\])*")|,(?=\s*[}\]])/g, (_, words?: string) => words ?? ''),
  );
