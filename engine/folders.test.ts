import { expect, it } from 'bun:test';
import { imports, lines } from '../checks';
import { byPlace, toldNowhere } from './folders';
import { projectOf } from './project';
import { madeUp } from './repo';
import type { Folders, Pack, Tenet } from './types';

const tenet = (id: string, check: Tenet['check']): Tenet => ({ id, says: id, why: 'x', ...(check && { check }) });
const pack: Pack = {
  name: 'own',
  about: '',
  folders: { server: 'server', store: '{server}/store', web: 'web' },
  tenets: [
    tenet('own/server', lines({ pattern: /x/, files: ['{server}'] })),
    tenet('own/store', imports({ files: ['{store}'], disallow: ['x'] })),
    tenet('own/sides', lines({ pattern: /x/, files: ['{server}', '{web}'] })),
    tenet('own/all', lines({ pattern: /x/ })),
  ],
};
const asked = (files: string[], folders: Folders = {}) => {
  const project = projectOf(madeUp(Object.fromEntries(files.map((file) => [file, '']))), { packs: [pack], folders });
  const { here, nowhere } = byPlace(project, project.tenets);
  return { here: here.map(({ id }) => id), told: toldNowhere(project, nowhere) };
};

it('says what it could not look at, and where the config can say that it is', () => {
  const { here, told } = asked(['src/one.ts']);
  expect(here).toEqual(['own/all']);
  expect(told).toContain('Not checked: 3 tenets, for code in `server` (server), which is not here');
  expect(asked(['src/one.ts'], { server: 'src', web: false }).here).toEqual(['own/server', 'own/sides', 'own/all']);
});

it('names a folder inside one that is there, and none the config says there is none of', () => {
  expect(asked(['server/one.ts']).told).toContain('Not checked: 1 tenet, for code in `server/store` (store)');
  expect(asked(['src/one.ts'], { server: false, store: false, web: false })).toEqual({ here: ['own/all'], told: undefined });
});
