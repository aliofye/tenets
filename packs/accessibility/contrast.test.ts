import { expect, it } from 'bun:test';
import { contrastOf, faintPairs, lightOf } from './contrast';

const between = (one: string, two: string) => {
  const [first, second] = [lightOf(one), lightOf(two)];
  return first && second ? Number(contrastOf(first, second).toFixed(1)) : null;
};

it('measures the contrast WCAG gives, however a colour is written', () => {
  expect(between('#000', '#ffffff')).toBe(21);
  expect(between('#767676', '#fff')).toBe(4.5);
  expect(between('rgb(118 118 118)', 'hsl(0 0% 100%)')).toBe(4.5);
  expect(between('rgb(100% 100% 100%)', '#000')).toBe(21);
  expect(between('0 0% 46.3%', '0 0% 100%')).toBe(4.5);
  expect(between('oklch(1 0 0)', 'oklch(0 0 0)')).toBe(21);
  // Tailwind gives red-600 as both of these.
  expect(between('oklch(57.7% 0.245 27.325)', '#fff')).toBe(between('#e7000b', '#fff'));
});

it('says nothing of a colour it cannot read, or one you see through', () => {
  for (const color of ['oklch(1 0 0 / 10%)', 'color-mix(in oklab, red, blue)', 'inherit', '#ffffff80']) {
    expect(lightOf(color)).toBeNull();
  }
});

it('finds the text in a theme that is too faint, in each of its blocks', () => {
  const css = `:root {
  --card: #fff;
  --card-foreground: #aaa;
  --background: var(--card);
  --foreground: #111;
}
.dark { --card: #111; --card-foreground: #aaa; }`;
  expect(faintPairs(css)).toEqual([3]);
});
