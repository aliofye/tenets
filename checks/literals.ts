interface Literal {
  line: number;
  length: number;
}
interface Found {
  start: number;
  length: number;
}

/** After one of these words a `/` starts a regular expression, not a division. */
const BEFORE_REGEX = /(?:^|[^\w$])(?:return|typeof|case|do|else|in|of|new|delete|void|throw|instanceof|yield|await)$/;

/** A string in quotes from `start`, its opening quote: where it ends, after the closing quote. */
const stringEnd = (source: string, start: number): number => {
  const quote = source[start];
  const scan = (at: number): number => {
    if (at >= source.length || source[at] === quote) {
      return at + 1;
    }
    return scan(source[at] === '\\' ? at + 2 : at + 1);
  };
  return scan(start + 1);
};

/** A regular expression from `start`, its opening slash: where it ends, after its flags. */
const regexEnd = (source: string, start: number): number => {
  const scan = (at: number, inClass: boolean): number => {
    const char = source[at];
    if (at >= source.length || char === '\n') {
      return at;
    }
    if (char === '\\') {
      return scan(at + 2, inClass);
    }
    if (char === '[' || char === ']') {
      return scan(at + 1, char === '[');
    }
    if (char === '/' && !inClass) {
      return at + 1;
    }
    return scan(at + 1, inClass);
  };
  const end = scan(start + 1, false);
  return end + (/^[a-z]*/.exec(source.slice(end))?.[0].length ?? 0);
};

/** Whether a `/` starts a regular expression, from the code before it: not after a value, a closing bracket or a literal. */
const startsRegex = (code: string): boolean => {
  const before = code.trimEnd();
  if (before === '' || BEFORE_REGEX.test(before)) {
    return true;
  }
  return !/[\w$)\]}'"`]$/.test(before);
};

/** What a literal stands as in the code read so far, and a literal with a `+` after it. */
const LITERAL = "'";
const JOINED = /'\s*\+\s*$/;

/** An open template literal: where it started, the text read so far, the braces open in its current `${…}`, and where in what was found the literal it is added to is. */
interface Template {
  start: number;
  text: number;
  braces: number;
  joins: number | undefined;
}

/**
 * Reads a source's string and template literals, stepping over comments and regular expressions. A template's
 * `${…}` is read as code, so a literal inside it counts on its own.
 */
class Scanner {
  private readonly source: string;
  private at = 0;
  private readonly found: Found[] = [];
  private readonly templates: Template[] = [];
  /** The code read outside literals and comments, to tell a regular expression from a division. */
  private code = '';

  constructor(source: string) {
    this.source = source;
  }

  readonly all = (): Literal[] => {
    while (this.at < this.source.length) {
      this.step();
    }
    return this.found.map(({ start, length }) => ({ line: this.source.slice(0, start).split('\n').length, length }));
  };

  private readonly step = (): void => {
    const { source, at } = this;
    const char = source[at] ?? '';
    const next = source[at + 1];
    if (char === '/' && next === '/') {
      this.skipTo(source.indexOf('\n', at), ' ');
      return;
    }
    if (char === '/' && next === '*') {
      this.skipTo(source.indexOf('*/', at) + 2, ' ');
      return;
    }
    if (char === '/' && startsRegex(this.code)) {
      this.skipTo(regexEnd(source, at), 'x');
      return;
    }
    if (char === "'" || char === '"') {
      this.quoted(at);
      return;
    }
    if (char === '`') {
      this.template({ start: at, text: 0, braces: 0, joins: this.joined() }, at + 1);
      return;
    }
    if (this.closesExpression(char)) {
      return;
    }
    this.code += char;
    this.at += 1;
  };

  /** Steps to `end` (the source's end when it is not found), counting what was stepped over as `stands`. */
  private readonly skipTo = (end: number, stands: string): void => {
    this.at = end <= this.at ? this.source.length : end;
    this.code += stands;
  };

  /** Where the literal just read is, when what comes next is added to it: `'one ' + 'two'` is one text, however it is split. */
  private readonly joined = (): number | undefined => (JOINED.test(this.code) && this.found.length > 0 ? this.found.length - 1 : undefined);

  /** Keeps a literal, as part of the one it is added to if there is one. */
  private readonly keep = (literal: Found, joins: number | undefined): void => {
    const first = joins === undefined ? undefined : this.found[joins];
    if (joins === undefined || !first) {
      this.found.push(literal);
    } else {
      this.found[joins] = { ...first, length: first.length + literal.length };
    }
  };

  private readonly quoted = (start: number): void => {
    const end = stringEnd(this.source, start);
    this.keep({ start, length: end - start - 2 }, this.joined());
    this.skipTo(end, LITERAL);
  };

  /** Reads a template's text from `from` up to its end or its next `${`. */
  private readonly template = (open: Template, from: number): void => {
    const { source } = this;
    const scan = (at: number): number => {
      if (at >= source.length || source[at] === '`' || (source[at] === '$' && source[at + 1] === '{')) {
        return at;
      }
      return scan(source[at] === '\\' ? at + 2 : at + 1);
    };
    const end = scan(from);
    const read = { ...open, text: open.text + (end - from) };
    if (source[end] === '$') {
      this.templates.push(read);
      this.skipTo(end + 2, '(');
      return;
    }
    this.keep({ start: read.start, length: read.text }, read.joins);
    this.skipTo(end + 1, LITERAL);
  };

  /** Counts a brace inside a template's `${…}`; the `}` that closes it goes back to the template's text. */
  private readonly closesExpression = (char: string): boolean => {
    const open = this.templates.at(-1);
    if (!open || (char !== '{' && char !== '}')) {
      return false;
    }
    if (char === '{') {
      open.braces += 1;
    } else if (open.braces > 0) {
      open.braces -= 1;
    } else {
      this.templates.pop();
      this.template(open, this.at + 1);
      return true;
    }
    return false;
  };
}

/** The source's string and template literals: the line each starts on, and how many characters of text it holds. */
export const literals = (source: string): Literal[] => new Scanner(source).all();
