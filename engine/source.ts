/** The source without its comments, which may name anything as an example, each line kept where it was. */
export const withoutComments = (source: string): string =>
  source.replace(/^\s*\/\*[\s\S]*?\*\//gm, (comment) => comment.replace(/[^\n]/g, '')).replace(/(^|[^:'"`\\])\/\/.*$/gm, '$1');

/** The line, counted from 1, that a place in a text is on. */
export const lineAt = (source: string, index: number): number => source.slice(0, index).split('\n').length;

/** Settings written as JSON with comments and trailing commas, as TypeScript and most tools allow. */
export const parseLoose = (text: string): unknown =>
  JSON.parse(
    text
      .replace(/("(?:\\.|[^"\\])*")|\/\/[^\n]*|\/\*[\s\S]*?\*\//g, (_, words?: string) => words ?? '')
      .replace(/("(?:\\.|[^"\\])*")|,(?=\s*[}\]])/g, (_, words?: string) => words ?? ''),
  );
