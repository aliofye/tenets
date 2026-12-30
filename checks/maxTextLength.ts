import { fileIn } from '../engine/paths';
import type { Check, FilePattern } from '../engine/types';
import { literals } from './literals';

/** No text in code is as long as `max` characters. A template's text is its own characters, without the code in its `${…}`. */
export const maxTextLength = ({ files, ignores = [], max }: { files: FilePattern[]; ignores?: FilePattern[]; max: number }): Check => ({
  finds: (repo) => {
    const [isMatch, isIgnored] = [fileIn(repo.where(files)), fileIn(repo.where(ignores))];
    return repo.modules
      .filter((file) => isMatch(file) && !isIgnored(file))
      .flatMap((file) =>
        literals(repo.read(file) ?? '')
          .filter(({ length }) => length >= max)
          .map(({ line, length }) => ({ file, line, says: `a text of ${length} characters` })),
      );
  },
});
