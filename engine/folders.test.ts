import { expect, it } from 'bun:test';
import { imports, lines } from '../checks';
import { byPlace, toldNowhere, toldUnseen, toldWaiting } from './folders';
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

it('leaves out a tenet that waits for a pack, and says so only to a project that names folders', () => {
  const layers = { ...tenet('app/layers', lines({ pattern: /x/ })), withPack: 'layout', example: { '{server}/a.ts': 'x' } };
  const waiting: Pack = { name: 'app', about: '', tenets: [layers] };
  const held = (config: { packs: Pack[]; folders?: Folders }) => projectOf(madeUp({}), config);
  expect(held({ packs: [waiting] }).tenets).toEqual([]);
  expect(toldWaiting(held({ packs: [waiting] }))).toBeUndefined();
  expect(toldWaiting(held({ packs: [waiting], folders: { server: 'src' } }))).toContain('Add `layout()` to `packs`');
  const elsewhere: Pack = { ...waiting, tenets: [{ ...layers, example: { 'a.ts': 'x' } }] };
  expect(toldWaiting(held({ packs: [elsewhere], folders: { server: 'src' } }))).toBeUndefined();
  const both = held({ packs: [waiting, { name: 'layout', about: '' }], folders: { server: 'src' } });
  expect(both.tenets.map(({ id }) => id)).toEqual(['app/layers']);
  expect(toldWaiting(both)).toBeUndefined();
});

it('names the tenets that look for code nobody has here', () => {
  const project = projectOf(madeUp({ 'a.ts': '' }), { packs: [], tenets: [tenet('own/server', lines({ pattern: /x/, files: () => [] }))] });
  const { nowhere } = byPlace(project, project.tenets);
  expect(toldUnseen(nowhere)).toContain('Not checked: 1 tenet, for no code here looks like what they are about: own/server');
  expect(toldNowhere(project, nowhere)).toBeUndefined();
});
