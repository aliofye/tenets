import type { Place, Places } from './types';

const ENDING = /(?:\.d)?\.[cm]?[jt]sx?$/;
const ROLE = /\{([a-zA-Z]+)\}/;

/** A place as a pattern: `*` is one name or part of one, and `**` any folders between. */
const pattern = (place: string): string =>
  place
    .replace(/^\.\//, '')
    .replace(/\/$/, '')
    .replace(/[.+()[\]$^|?{}\\]/g, String.raw`\$&`)
    .replaceAll(/\*\*\/|\*\*|\*/g, (stars) => ({ '*': '[^/]*', '**': '.*', '**/': '(?:.+/)?' })[stars] ?? stars);

/** What may follow a place: nothing after one with an ending, and what is in the folder or the module's ending after another. */
const rest = (place: Place): string => (ENDING.test(place) ? '' : String.raw`(?:/.*|(?:\.d)?\.[cm]?[jt]sx?)?`);

/** Whether a file is in one of the places. A place with an ending is that file alone; one without may be a folder or a module. */
export const fileIn = (places: Place[]): ((file: string) => boolean) => {
  if (places.length === 0) return () => false;
  if (places.includes('.')) return () => true;
  const all = new RegExp(`^(?:${places.map((place) => pattern(place) + rest(place)).join('|')})$`);
  return (file) => all.test(file);
};

/** Whether what an import reaches, written without its ending, is in one of the places. */
export const targetIn = (places: Place[]): ((target: string) => boolean) => {
  if (places.length === 0) return () => false;
  const all = new RegExp(`^(?:${places.map((place) => pattern(place.replace(ENDING, ''))).join('|')})(?:/.*)?$`);
  return (target) => all.test(target.replace(ENDING, ''));
};

const listOf = (place: Place | Place[] | false): Place[] => (place === false ? [] : [place].flat());

/** A path with `.` folders and doubled slashes taken out, so a role may stand for the top of the project. */
const tidied = (place: Place): Place => (place === '.' ? place : place.replace(/^(?:\.\/)+/, ''));

/** Each place with its `{role}`s filled in, once for each place a role stands for, and not at all when it stands for none. */
export const filledIn = (places: Places, asked: Place[]): Place[] =>
  asked.flatMap((place) => {
    const [whole, role = ''] = ROLE.exec(place) ?? [];
    if (whole === undefined) return [tidied(place)];
    const found = places[role];
    if (found === undefined) throw new Error(`No pack has a place called {${role}}, in "${place}". There are: ${Object.keys(places).toSorted().join(', ')}`);
    return filledIn(
      places,
      listOf(found).map((one) => place.replace(whole, () => one)),
    );
  });

/** A text with each `{role}` as the project's own path. A role it has no place for keeps the name of the role. */
export const filledText = (places: Places, text: string): string =>
  text.replaceAll(new RegExp(ROLE, 'g'), (whole, role: string) => (places[role] === undefined ? whole : filledIn(places, [whole]).join(' or ') || role));

/** A place as the globs other tools take: the file or folder itself, and all that is in it. */
export const globsOf = (place: Place): string[] => {
  if (place === '.') return ['**'];
  return /[^/]\.[^/]+$/.test(place) ? [place] : [`${place}/**`, `${place}.*`];
};
