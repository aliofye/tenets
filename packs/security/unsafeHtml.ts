import { withoutComments } from '../../checks';

/** Setting HTML from something other than a fixed text. */
const SETS_HTML =
  /\bdangerouslySetInnerHTML=\{\{\s*__html:\s*(?<prop>[^}]*)|\.(?:inner|outer)HTML\s*\+?=(?!=)\s*(?<set>[^;\n]*)|\.insertAdjacentHTML\([^,\n]*,\s*(?<inserted>[^;\n]*)|\bdocument\.write(?:ln)?\((?<written>[^;\n]*)/g;

/** JSON for a `<script>`, with every `<` written so that it can close no tag, as Next.js advises for JSON-LD, and nothing after it. */
const ESCAPED_JSON =
  /^JSON\.stringify\((?:[^()]|\([^()]*\))*\)\s*\.(?:replace\(\s*\/<\/g|replaceAll\(\s*(?:\/<\/g|'<'|"<"))\s*,\s*(?<quote>['"`])\\\\u003c\k<quote>\s*,?\s*\)\s*(?![\s+.?|&[])/i;

/** Text that was cleaned on the spot, or that is written in the code. */
const isSafe = (html: string): boolean => /\bsanitize\w*\(|^(?:''|""|``|'[^'\n]*'|"[^"\n]*")\s*[,)]*\s*(?:\/\/.*)?$/i.test(html.trim());

/** The lines that put HTML on the page which may hold a script. */
export const unsafeHtml = (source: string): number[] => {
  const code = withoutComments(source);
  return [...code.matchAll(SETS_HTML)]
    .filter((match) => {
      const html = match.slice(1).find((value) => typeof value === 'string') ?? '';
      const isEscaped = ESCAPED_JSON.test(code.slice(match.index + match[0].length - html.length));
      return !isEscaped && !isSafe(html);
    })
    .map(({ index }) => code.slice(0, index).split('\n').length);
};
