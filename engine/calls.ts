import { lineAt } from './source';

/** A text in the code, a bracket or a comma, or what lies between. A template may hold values, and those a text of their own. */
const PART = /'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"|`(?:\\[^]|\$\{(?:[^{}`]|\{[^{}]*\}|`[^`]*`)*\}|\$(?!\{)|[^`\\$])*`|[()[\]{},]|[^'"`()[\]{},]+|['"`]/g;
const DEPTH: Record<string, number> = { '(': 1, '[': 1, '{': 1, ')': -1, ']': -1, '}': -1 };
/** As much of a call as is read. */
const LONGEST = 4000;

/** A call in some code: the line it starts on, what it is given, and the code that follows it. */
export interface Call {
  line: number;
  args: string[];
  after: string;
}

const read = (code: string): { args: string[]; length: number } => {
  const walk = [...code.matchAll(PART)].reduce(
    ({ depth, args, length }, { 0: part }) => {
      if (depth < 0) {
        return { depth, args, length };
      }
      if (depth === 0 && part === ',') {
        return { depth, args: [...args, ''], length: length + 1 };
      }
      const next = depth + (DEPTH[part] ?? 0);
      return { depth: next, args: next < 0 ? args : [...args.slice(0, -1), `${args.at(-1) ?? ''}${part}`], length: length + part.length };
    },
    { depth: 0, args: [''], length: 0 },
  );
  return { args: walk.args.map((arg) => arg.trim()).filter(Boolean), length: walk.length };
};

/** Every call whose start, up to its opening bracket, matches. */
export const callsTo = (start: RegExp, source: string): Call[] =>
  [...source.matchAll(new RegExp(start, `g${start.flags.replace('g', '')}`))].map(({ index, 0: name }) => {
    const code = source.slice(index + name.length, index + name.length + LONGEST);
    const { args, length } = read(code);
    return { line: lineAt(source, index), args, after: code.slice(length) };
  });
