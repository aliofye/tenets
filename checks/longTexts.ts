import { fileIn } from '../engine/places';
import type { Check, Place } from '../engine/types';
import { literals } from './literals';

/** No text in code is as long as `limit` characters. A template's text is its own characters, without the code in its `${…}`. */
export const longTexts = ({ within, outside = [], limit }: { within: Place[]; outside?: Place[]; limit: number }): Check => ({
  finds: (repo) => {
    const [isWithin, isOutside] = [fileIn(repo.where(within)), fileIn(repo.where(outside))];
    return repo.modules
      .filter((file) => isWithin(file) && !isOutside(file))
      .flatMap((file) =>
        literals(repo.read(file) ?? '')
          .filter(({ length }) => length >= limit)
          .map(({ line, length }) => ({ file, line, says: `a text of ${length} characters` })),
      );
  },
});
