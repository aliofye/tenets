/** A line that may start a section: its level, as in Markdown, and its words. */
interface Heading {
  at: number;
  level: number;
  text: string;
}

/** Code and comments in a changelog, which hold no headings of its own. */
const ASIDE = /^(?<fence>```|~~~)[^]*?^\k<fence>|<!--[^]*?-->/gm;
/** A version alone on its line, or with its date: how a changelog in plain text starts a section. */
const ALONE = /^[*_[]*v?\d+\.\d+\.\d+[^\s]*(?:\s+[-–—/(]*\s*[\d(][^a-z]*)?$/i;

const headingsIn = (text: string): Heading[] => {
  const lines = text.replaceAll(ASIDE, (aside) => aside.replaceAll(/[^\n]/g, ' ')).split('\n');
  return lines.flatMap((line, at) => {
    const marks = /^(?<marks>#{1,6})\s/.exec(line)?.groups?.marks;
    const isUnderlined = line.trim() !== '' && /^(?:={3,}|-{3,})\s*$/.test(lines[at + 1] ?? '');
    return marks !== undefined || isUnderlined || ALONE.test(line.trim()) ? [{ at, level: marks?.length ?? 2, text: line }] : [];
  });
};

/** `1.2.0` as it stands in a heading, and not as a part of `11.2.0`, `1.2.0.1` or `1.2.0-beta.1`. */
const naming = (version: string): RegExp => new RegExp(String.raw`(?<![\d.])${version.replaceAll('.', String.raw`\.`)}(?![\d.]*\d|-[a-z\d])`, 'i');
const UNRELEASED = /\b(?:unreleased|next)\b/i;

/** Whether it says something: more than headings, and the links of a list at its foot. */
const saysSomething = (body: string): boolean => body.split('\n').some((line) => /\w/.test(line) && !/^(?:#{1,6}\s|\[[^\]]+\]:\s)/.test(line.trim()));

/** What a changelog says under a heading, or nothing when it has no such section or an empty one. */
const under = (text: string, isIt: (heading: string) => boolean): string | undefined => {
  const headings = headingsIn(text);
  const start = headings.find((one) => isIt(one.text));
  if (start === undefined) {
    return undefined;
  }
  // Some tools give a small version a lower heading than a big one.
  const end = headings.find((one) => one.at > start.at && (one.level <= start.level || (one.level <= 2 && /\d+\.\d+\.\d+/.test(one.text))));
  const body = text
    .split('\n')
    .slice(start.at + 1, end?.at)
    .join('\n')
    .replace(/^(?:={3,}|-{3,})\s*$/m, (line, at: number) => (at === 0 ? '' : line))
    .trim();
  return saysSomething(body) ? body : undefined;
};

/** What a changelog says of a version, such as `1.2.0`, or of `unreleased`. */
export const sectionOf = (text: string, version: string): string | undefined =>
  under(text, (heading) => (version === 'unreleased' ? UNRELEASED : naming(version)).test(heading));

/** One with no section of its own that leads to the releases of its host, which are then the changelog. */
export const leadsToReleases = (text: string): boolean =>
  /\/releases\b/.test(text) && !headingsIn(text).some((one) => /\d+\.\d+\.\d+/.test(one.text) || UNRELEASED.test(one.text));
