import { withoutComments } from '../../checks';

/** Setting HTML from something other than a fixed text. */
const SETS_HTML =
  /\bdangerouslySetInnerHTML=\{\{\s*__html:\s*([^}]*)|\.(?:inner|outer)HTML\s*\+?=(?!=)\s*([^;\n]*)|\.insertAdjacentHTML\([^,\n]*,\s*([^;\n]*)|\bdocument\.write(?:ln)?\(([^;\n]*)/g;

/** Text that was cleaned on the spot, or that is written in the code. */
const isSafe = (html: string): boolean => /\bsanitize\w*\(|^(?:''|""|``|'[^'\n]*'|"[^"\n]*")\s*[,)]*\s*(?:\/\/.*)?$/i.test(html.trim());

/** The lines that put HTML on the page which may hold a script. */
export const unsafeHtml = (source: string): number[] => {
  const code = withoutComments(source);
  return [...code.matchAll(SETS_HTML)]
    .filter(([, ...values]) => !isSafe(values.find((value) => typeof value === 'string') ?? ''))
    .map(({ index }) => code.slice(0, index).split('\n').length);
};
