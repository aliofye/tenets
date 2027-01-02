import { createHash } from 'node:crypto';

/** How a part of a file is marked as Tenets', in the comments that kind of file has. */
interface Marks {
  start: (id: string) => string;
  end: string;
  found: RegExp;
  laidOut: RegExp;
}

const ABOUT = 'this part is from Tenets, and an update brings it up to date';

export const MARKDOWN: Marks = {
  start: (id) => `<!-- tenets ${id}: ${ABOUT} -->`,
  end: '<!-- /tenets -->',
  // The second way is how it began before parts had an id.
  found: /<!-- tenets(?: (?<mark>[0-9a-f]{8}): [^\n]*|: `tenets add` writes this part) -->\r?\n(?<body>[\s\S]*?)\r?\n<!-- \/tenets -->/,
  laidOut: /[\s*_\\-]+/g,
};

export const SHELL: Marks = {
  start: (id) => `# tenets ${id}: ${ABOUT}`,
  end: '# /tenets',
  found: /^# tenets (?<mark>[0-9a-f]{8}):[^\n]*\n(?<body>[\s\S]*?)\n# \/tenets\r?$/m,
  laidOut: /\r/g,
};

/** What a part says, but for the signs a formatter of such a file may change. */
const idOf = (body: string, { laidOut }: Marks): string => createHash('sha256').update(body.replace(laidOut, '')).digest('hex').slice(0, 8);

/** Where the part is, and whether someone changed it since Tenets wrote it. One from before parts had an id is taken for unchanged. */
const partIn = (text: string, marks: Marks): { start: number; end: number; isTheirs: boolean } | undefined => {
  const part = marks.found.exec(text);
  if (!part) {
    return undefined;
  }
  const [whole, id, body = ''] = part;
  return { start: part.index, end: part.index + whole.length, isTheirs: id !== undefined && id !== idOf(body, marks) };
};

/** The text with this part in it: in place of the one there, or after the rest, which stays as it is. Nothing when someone changed the part: it is theirs then. */
export const withPart = (text: string, body: string, marks: Marks): string | undefined => {
  const written = `${marks.start(idOf(body, marks))}\n${body}\n${marks.end}`;
  const part = partIn(text, marks);
  if (part?.isTheirs === true) {
    return undefined;
  }
  return part ? `${text.slice(0, part.start)}${written}${text.slice(part.end)}` : `${text}${text === '' ? '' : '\n'}${written}\n`;
};

/** The text as it was before the part came. Nothing when someone changed the part. */
export const withoutPart = (text: string, marks: Marks): string | undefined => {
  const part = partIn(text, marks);
  if (!part) {
    return text;
  }
  if (part.isTheirs) {
    return undefined;
  }
  const [before, after] = [text.slice(0, part.start), text.slice(part.end).replace(/^\r?\n/, '')];
  const own = before.replace(/\r?\n$/, '');
  // What was written after the part since starts on a line of its own.
  return `${after === '' || own === '' || own.endsWith('\n') ? own : before}${after}`;
};

export const hasPart = (text: string, marks: Marks): boolean => marks.found.test(text);
