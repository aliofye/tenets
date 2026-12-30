import type { Door, LayerRule, Place } from '../../../core/types';
import { isInOneOf, placePattern } from './places';
import { withoutComments } from './words';

const WHY =
  'it works something out from what it is given: have the service that calls it read this and pass it in, so a test needs no fakes and the same input always gives the same answer';
/** Node's modules that reach outside the program. */
const OUTSIDE = String.raw`node:(?:fs|child_process|http|https|http2|net|tls|dns|os|worker_threads)(?:/.*)?|server/(?:store|integrations)/.*`;
/** What changes between two calls with the same input. */
const HIDDEN_INPUT = /\bDate\.now\(|\bnew Date\(\)|\bMath\.random\(|\bcrypto\.random|\brandomUUID\(|\bfetch\(|\bprocess\.(?:env|cwd|argv)\b/;

/** A pure module imports nothing that reads or writes, and no package that has a door. */
export const pureRule = (pure: Place[], doors: Door[]): LayerRule[] => {
  const packages = doors.flatMap(({ to }) => (to === undefined || /^(server|web|mobile|shared)\//.test(to) ? [] : [placePattern(to)]));
  if (pure.length === 0) return [];
  return [{ from: new RegExp(`^(?:${pure.map(placePattern).join('|')})$`), never: new RegExp(`^(?:${[OUTSIDE, ...packages].join('|')})$`), why: WHY }];
};

/** Each line of a pure module that takes an input nobody passed it: the time, chance, the network or the environment. */
export const hiddenInputs = (pure: Place[], files: string[], read: (file: string) => string): string[] =>
  files
    .filter((file) => isInOneOf(pure, file))
    .flatMap((file) =>
      withoutComments(read(file))
        .split('\n')
        .flatMap((line, index) => (HIDDEN_INPUT.test(line) ? [`${file}:${index + 1}: ${line.trim()}\n  ${WHY}`] : [])),
    );
