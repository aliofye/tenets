import { expect, it } from 'bun:test';
import { hiddenFocus } from './focus';

it('finds an outline that is taken away, with nothing in its place', () => {
  for (const line of ['a { outline: 0; }', 'a:focus { outline: none; }', '<a className="outline-none" />', '<Input className="focus-visible:ring-0" />']) {
    expect(hiddenFocus(line)).toEqual([1]);
  }
});

it('lets it be where the focus shows in another way', () => {
  for (const line of [
    'a { outline: none; } a:focus-visible { box-shadow: 0 0 2px blue; }',
    '<a className="outline-none focus-visible:ring-2" />',
    '<a className="outline-none [&:focus-visible>img]:ring-2" />',
    '<a className="outline-none focus-visible:after:border" />',
    '<a className="outline-offset-2" />',
    'a:focus:not(:focus-visible) { outline: none; }',
    'a { outline: none; } a:focus-visible { @apply ring-2; }',
    'a { outline: 0.125rem solid red; }',
    '/* never write outline: none */',
    '<main tabIndex={-1} className="outline-none" />',
    '<Item className="outline-none data-[highlighted]:bg-accent" />',
  ]) {
    expect(hiddenFocus(line)).toEqual([]);
  }
});
