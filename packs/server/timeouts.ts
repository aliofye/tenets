import { callsTo, withoutComments } from '../../checks';
import type { Call } from '../../checks';

/** `fetch(url) {` and `fetch(url): void` say what a function of that name is, and call nothing. */
const isDefinition = ({ after }: Call): boolean => /^(?:\s*\{|:)/.test(after);

/** Whether a call surely has no signal. A request, or options, made elsewhere may have it there. */
const isUnbounded = ({ args: [address = '', options = '{}'] }: Call): boolean =>
  options.startsWith('{') && !/\bsignal\b|\.\.\./.test(options) && !/^(?:new Request\b|(?:r|req|\w*request)$)/i.test(address);

/** The lines that call `fetch` and would wait for ever. */
export const unboundedFetches = (source: string): number[] =>
  callsTo(/(?<![.\w$]|function\s)(?:globalThis\.)?fetch\(/, withoutComments(source))
    .filter((call) => !isDefinition(call) && isUnbounded(call))
    .map(({ line }) => line);
