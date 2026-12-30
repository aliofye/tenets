import type { Apart, Door, LayerRule, Place } from '../../../core/types';

/** A place as a pattern: `*` is one name or part of one, `**` any folders between, and what is in a folder counts as the folder. */
export const placePattern = (place: Place): string =>
  place
    .replace(/\/$|\.tsx?$/, '')
    .replace(/[.+()[\]$^|?{}\\]/g, String.raw`\$&`)
    .replaceAll(/\*\*\/|\*/g, (star) => (star === '*' ? '[^/]*' : '(?:.+/)?'))
    .concat(String.raw`(?:/.*|\.tsx?)?`);

const anyOf = (places: Place[]): string => `(?:${places.map(placePattern).join('|')})$`;

/** Whether a file, or what an import reaches, is in a place. */
export const isIn = (place: Place, target: string): boolean => new RegExp(`^${placePattern(place)}$`).test(target);
export const isInOneOf = (places: Place[], target: string): boolean => places.some((place) => isIn(place, target));

/** Nothing outside the door imports what is behind it. */
export const doorRules = (doors: Door[]): LayerRule[] =>
  doors.flatMap(({ to, taking, from, why }) =>
    to === undefined
      ? []
      : [
          {
            from: new RegExp(`^(?!${anyOf([to, ...from])})`),
            never: new RegExp(`^${anyOf([to])}`),
            unless: ({ values }) => taking !== undefined && !values.some((name) => name === '*' || taking.includes(name)),
            why,
          },
        ],
  );

export const apartRules = (sides: Apart[]): LayerRule[] =>
  sides.map(({ folder, from, why }) => ({ from: new RegExp(`^${anyOf([folder])}`), never: new RegExp(`^${anyOf(from)}`), why }));
