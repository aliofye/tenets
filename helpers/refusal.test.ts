import { expect, it } from 'vitest';
import { Refusal } from './refusal';

it('carries its reason and status, a bad request unless told otherwise', () => {
  expect(new Refusal('Name the order')).toMatchObject({ message: 'Name the order', status: 400, name: 'Refusal' });
  expect(new Refusal('There is no such order', 404).status).toBe(404);
});
