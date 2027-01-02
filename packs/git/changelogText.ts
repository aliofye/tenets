/** A line that starts a section: its level, as in Markdown, and its words without the addresses of its links. */
interface Heading {
  at: number;
  level: number;
  text: string;
}

/** Code and comments in a changelog, which hold no headings of its own. */
const ASIDE = /^(?<fence>```|~~~)[^]*?^\k<fence>|<!--[^]*?-->/gm;
const MARKED = /^ {0,3}(?:(?<marks>#{1,6})\s|<h(?<level>[1-6])\b)/i;
const DATE = String.raw`(?:[\s\d()[\]/.,:*_–—-]|released|on|of|st|nd|rd|th|jan|feb|mar|apr|may|june?|july?|aug|sept?|oct|nov|dec|uary|ruary|ch|il|ust|ember|ober)*`;
/** A version alone on its line, or with its date: how a changelog in plain text starts a section. */
const ALONE = new RegExp(String.raw`^[*_[]*(?:version\s+|release\s+)?v?\d+\.\d+\.\d+(?:-[a-z\d.-]+)?${DATE}$`, 'i');
const LIST_ITEM = /^\s*(?:[-*+>|]|\d+[.)])\s/;

/** An address names other versions, as the one from which to compare. */
const withoutAddresses = (line: string): string => line.replaceAll(/\]\([^)]*\)/g, ']').replaceAll(/https?:\/\/[^\s)>]+|<[^>]*>/g, '');

const levelOf = (lines: string[], at: number): number | undefined => {
  const line = lines[at] ?? '';
  const { marks, level } = MARKED.exec(line)?.groups ?? {};
  if (marks !== undefined || level !== undefined) {
    return marks?.length ?? Number(level);
  }
  // A line beneath a list item only parts it from what comes next.
  const isUnderlined = line.trim() !== '' && !LIST_ITEM.test(line) && /^ {0,3}(?:={3,}|-{3,})\s*$/.test(lines[at + 1] ?? '');
  return isUnderlined || ALONE.test(line.trim()) ? 2 : undefined;
};

const headingsIn = (lines: string[]): Heading[] =>
  lines.flatMap((line, at) => {
    const level = levelOf(lines, at);
    return level === undefined ? [] : [{ at, level, text: withoutAddresses(line) }];
  });

/** `1.2.0` as it stands in a line, and not as a part of `11.2.0`, `1.2.0.1` or `1.2.0-beta.1`. The last zero may be left out. */
const naming = (version: string): string => {
  const [major = '', minor = '', patch = ''] = version.split('.');
  return String.raw`(?<![\d.])${major}\.${minor}${patch === '0' ? String.raw`(?:\.0)?` : String.raw`\.${patch}`}(?!\.?\d|-[a-z\d])`;
};
const UNRELEASED = String.raw`\b(?:unreleased|next)\b`;
const A_VERSION = /\d+\.\d+/;

/** Whether it says something, in any language: more than headings, and the links of a list at its foot. */
const saysSomething = (body: string): boolean =>
  body.split('\n').some((line) => /[\p{L}\p{N}]/u.test(line) && !/^(?:#{1,6}\s|\[[^\]]+\]:\s)/.test(line.trim()));

/** What a changelog says of a version, such as `1.2.0`, or of `unreleased`. Nothing when it has no such section, or an empty one. */
export const sectionOf = (text: string, version: string): string | undefined => {
  const name = version === 'unreleased' ? UNRELEASED : naming(version);
  const all = text.replaceAll('\r\n', '\n');
  const lines = all.replaceAll(ASIDE, (aside) => aside.replaceAll(/[^\n]/g, ' ')).split('\n');
  const headings = headingsIn(lines);
  const start = headings.find((one) => new RegExp(name, 'i').test(one.text));
  if (start === undefined) {
    // One that gives each version a line, in a list or a table.
    return lines.find((line) => new RegExp(String.raw`^\s*[-*+|>][\s|*[]*v?${name}.*\p{L}`, 'iu').test(withoutAddresses(line)))?.trim();
  }
  // Some tools give a small version a lower heading than a big one.
  const end = headings.find(({ at, level, text: words }) => at > start.at && (level <= start.level || (level <= 2 && A_VERSION.test(words))));
  const body = all
    .split('\n')
    .slice(start.at + 1, end?.at)
    .join('\n')
    .replace(/^ {0,3}(?:={3,}|-{3,})\s*\n/, '')
    .trim();
  return saysSomething(body) ? body : undefined;
};

/** One with no section of its own that leads to the releases of its host, which are then the changelog. */
export const leadsToReleases = (text: string): boolean =>
  /\/releases\b/.test(text) && !headingsIn(text.split(/\r?\n/)).some((one) => A_VERSION.test(one.text) || new RegExp(UNRELEASED, 'i').test(one.text));
