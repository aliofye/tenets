import { expect, it } from 'bun:test';
import { DomainError } from './domainError';

it('carries its code and its message', () => {
  expect(new DomainError('not_found', 'There is no such order')).toMatchObject({ code: 'not_found', message: 'There is no such order', name: 'DomainError' });
});
