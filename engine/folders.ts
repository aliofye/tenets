import { fileIn } from './paths';
import type { Project, Repo, Tenet, Where } from './types';

const namesIn = (files: Where): string[] =>
  (typeof files === 'function' ? [] : files).flatMap((file) => [...file.matchAll(/\{(?<name>[a-zA-Z]+)\}/g)].map(([, name = '']) => name));

/** Whether files are asked for by a folder's name or by what finds them, and the project has none: it has no such part, or keeps it somewhere else. */
export const isNowhere = (repo: Repo, files: Where = []): boolean =>
  typeof files === 'function' ? repo.where(files).length === 0 : namesIn(files).length > 0 && !repo.files.some(fileIn(repo.where(files)));

/** The tenets that have something to look at, and those whose every check looks in folders that are not there. */
export const byPlace = ({ repo }: Project, tenets: Tenet[]): { here: Tenet[]; nowhere: Tenet[] } => {
  const hasPlace = ({ check = [] }: Tenet) => [check].flat().some(({ files }) => !isNowhere(repo, files));
  return { here: tenets.filter(hasPlace), nowhere: tenets.filter((tenet) => !hasPlace(tenet)) };
};

/** That a config names folders which nothing reads, since the tenets about them wait for a pack. */
export const toldWaiting = ({ config, waiting }: Project): string | undefined => {
  const placed = waiting.filter(({ example = {} }) => Object.keys(example).some((file) => namesIn([file]).length > 0));
  const packs = [...new Set(placed.flatMap(({ withPack = [] }) => withPack))];
  if (packs.length === 0 || Object.keys(config.folders ?? {}).length === 0) {
    return undefined;
  }
  return `Not checked: ${placed.length} tenets that go by your \`folders\`. Add \`${packs.join('()` and `')}()\` to \`packs\` in tenets.config.ts to hold to them`;
};

const counted = ({ length }: Tenet[]): string => `${length} ${length === 1 ? 'tenet' : 'tenets'}`;
const findsFiles = ({ check = [] }: Tenet): boolean => [check].flat().every(({ files }) => typeof files === 'function');

/** That no code here is what some tenets are about, so nobody takes a server Tenets cannot see for one that is right. */
export const toldUnseen = (nowhere: Tenet[]): string | undefined => {
  const unseen = nowhere.filter(findsFiles);
  if (unseen.length === 0) {
    return undefined;
  }
  return `Not checked: ${counted(unseen)}, for no code here looks like what they are about: ${unseen.map(({ id }) => id).join(', ')}`;
};

/** Which folders are not there, by the first each check asks for, so nobody takes what was never looked at for right. One the config says there is none of needs no word. */
export const toldNowhere = ({ repo }: Project, nowhere: Tenet[]): string | undefined => {
  const names = [...new Set(nowhere.flatMap(({ check = [] }) => [check].flat().flatMap(({ files = [] }) => namesIn(files).slice(0, 1))))];
  const folders = names.flatMap((name) => repo.where([`{${name}}`]).map((path) => ({ name, path }))).filter(({ path }) => !repo.files.some(fileIn([path])));
  // One inside another that is not there says nothing more.
  const outer = folders.filter(({ path }) => !folders.some((other) => path.startsWith(`${other.path}/`)));
  if (outer.length === 0) {
    return undefined;
  }
  return `Not checked: ${counted(nowhere.filter((tenet) => !findsFiles(tenet)))}, for code in ${outer.map(({ name, path }) => `\`${path}\` (${name})`).join(', ')}, which is not here. If you keep it somewhere else, say where under \`folders\` in tenets.config.ts, or \`false\` if you have none`;
};
