import { expect, it } from 'bun:test';
import { SINS } from './client/sins';
import { ids, packs, page } from './page';

const html = page(300);

it('shows every tenet once, under the id a link to it names', () => {
  const shown = [...html.matchAll(/<li id="(?<id>[^"]+)" data-tenet>/g)].map(([, id]) => id ?? '');
  expect(shown.toSorted()).toEqual(ids.toSorted());
});

it('lists every pack in its contents', () => {
  const listed = [...html.matchAll(/data-choose="(?<name>[^"]+)"/g)].map(([, name]) => name ?? '');
  expect(listed).toEqual(packs.map(({ name }) => name));
});

it('has words for every tenet in its headline, and for no other', () => {
  expect(Object.keys(SINS).toSorted()).toEqual(ids.toSorted());
});
