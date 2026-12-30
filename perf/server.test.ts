import { expect, it } from 'bun:test';
import { secondsOf } from './server';

it('reads the time a process has used, as macOS and Linux write it', () => {
  expect(['0:02.50', '1:00:02', '2-01:00:00'].map(secondsOf)).toEqual([2.5, 3602, 176_400]);
});
