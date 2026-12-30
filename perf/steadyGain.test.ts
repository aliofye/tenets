import { expect, it } from 'bun:test';
import { steadyGain } from './steadyGain';

it('counts what is gained in every stretch', () => {
  expect(steadyGain([200, 210, 220, 230, 240])).toBe(40);
});

it('still sees a leak when the browser tidies up once', () => {
  expect(steadyGain([273, 293, 270, 290, 310])).toBe(80);
});

it('lets a page fill up and settle', () => {
  expect(steadyGain([212, 243, 240, 243, 243])).toBe(0);
  expect(steadyGain([212])).toBe(0);
});
