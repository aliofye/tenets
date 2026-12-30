import { literals } from './literals';

export type LongStringRule = {
  covers: (file: string) => boolean;
  /** A literal of this many characters or more is too long. */
  limit: number;
  /** What to do with one instead. */
  instead: string;
  /** Literals that truly can't move, by `file:line`, each with the reason. */
  exceptions?: Record<string, string>;
};

/** Each literal that is too long, as `file:line: N characters`. A template's text is its own characters, without the code in its `${…}`. */
export const longStrings = ({ covers, limit, instead, exceptions = {} }: LongStringRule, files: string[], read: (file: string) => string): string[] =>
  files
    .filter(covers)
    .flatMap((file) =>
      literals(read(file))
        .filter(({ length }) => length >= limit)
        .map(({ line, length }) => ({ where: `${file}:${line}`, length })),
    )
    .filter(({ where }) => !(where in exceptions))
    .map(({ where, length }) => `${where}: ${length} characters, ${instead}`);
