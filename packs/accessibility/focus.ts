/** Takes the outline away: in CSS, and in the classes Tailwind has for it. */
const HIDES =
  /\boutline\s*:\s*(?:none|0)(?![\w.%])|(?<![\w-])outline-(?:none|hidden|0)(?![\w-])|\bfocus(?:-visible|-within)?:(?:ring|outline)-(?:0|none|hidden)\b/;

/** What puts something where the focus is, or needs nothing there. */
const SHOWS = [
  // A class, however deep the variant: `focus-visible:ring-2`, `[&:focus-visible>img]:ring-2`.
  /[^\s'"`]*\bfocus(?:-visible|-within)?\b[^\s'"`]*:(?!(?:ring|outline)-(?:0|none|hidden)\b)(?:ring|outline|border|bg|shadow|underline|opacity)\b/,
  // A list that moves its own focus, and a component that is told of it.
  /\bdata-\[?(?:highlighted|focus|selected|active)|\baria-selected:|\bisFocus(?:ed|Visible)\b/,
  // A rule of CSS, and the outline kept for the keyboard only.
  /:focus(?:-visible|-within)?\b[^{}]*\{[^}]*(?:@apply\b[^;}]*\b(?:ring|outline|border|bg|shadow)-(?!0|none|hidden)|\b(?:outline|box-shadow|border|background)(?:-color)?\s*:(?!\s*(?:none|0)\s*[;}]))/,
  /:focus:not\(:focus-visible\)/,
  // Only the code moves the focus here, as a link that skips to the text does.
  /\btabIndex=\{-1\}|\btabindex="-1"/,
];

/** The lines that hide where the focus is, in a file that shows it in no other way. */
export const hiddenFocus = (source: string): number[] => {
  const code = source.replaceAll(/\/\*[\s\S]*?\*\//g, (comment) => comment.replaceAll(/[^\n]/g, ''));
  return SHOWS.some((shows) => shows.test(code)) ? [] : code.split('\n').flatMap((line, index) => (HIDES.test(line) ? [index + 1] : []));
};
