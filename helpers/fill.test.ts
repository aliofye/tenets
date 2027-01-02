import { describe, expect, it } from 'bun:test';
import { fill } from './fill';

describe('fill', () => {
  it('puts each value in its placeholder, numbers too', () => {
    expect(fill('Hello {{name}}, you have {{count}} runs. Bye {{name}}.', { name: 'Ann', count: 3 })).toBe('Hello Ann, you have 3 runs. Bye Ann.');
  });

  it('shows a section only when its value is truthy', () => {
    const template = 'Start.{{#pr}} Open {{url}}.{{/pr}} End.';
    expect(fill(template, { pr: true, url: 'x/1' })).toBe('Start. Open x/1. End.');
    expect(fill(template, { pr: false })).toBe('Start. End.');
    expect(fill(template, { pr: '', url: 'x/1' })).toBe('Start. End.');
    expect(fill(template, { pr: 'yes', url: 'x/1' })).toBe('Start. Open x/1. End.');
  });

  it('takes the line break of a section tag alone on its line', () => {
    const template = 'One.\n{{#two}}\nTwo.\n{{/two}}\nThree.\n';
    expect(fill(template, { two: true })).toBe('One.\nTwo.\nThree.');
    expect(fill(template, { two: false })).toBe('One.\nThree.');
  });

  it('fills sections inside sections', () => {
    const template = '{{#outer}}A{{#inner}}B{{/inner}}C{{/outer}}';
    expect(fill(template, { outer: true, inner: true })).toBe('ABC');
    expect(fill(template, { outer: true, inner: false })).toBe('AC');
    expect(fill(template, { outer: false, inner: true })).toBe('');
  });

  it('drops only the last line break of the file', () => {
    expect(fill('Text.\n\n', {})).toBe('Text.\n');
    expect(fill('Text.', {})).toBe('Text.');
  });

  it('ends without a line break when the file ends with a section', () => {
    const template = 'One.\n{{#two}}\n\nTwo.\n{{/two}}\n';
    expect(fill(template, { two: true })).toBe('One.\n\nTwo.');
    expect(fill(template, { two: false })).toBe('One.');
  });

  it('leaves a value as it is, even one that looks like a placeholder', () => {
    expect(fill('Say {{what}}.', { what: '{{name}} and {{#x}}' })).toBe('Say {{name}} and {{#x}}.');
  });

  it('throws on a placeholder with no value', () => {
    expect(() => fill('Hello {{name}}.', {}, 'greeting')).toThrow('Template greeting: no value for {{name}}');
    expect(() => fill('Hello {{name}}.', { name: undefined })).toThrow('no value for {{name}}');
    expect(() => fill('Hello {{name}}.', { name: true })).toThrow('no value for {{name}}');
  });

  it('throws on a section with no value', () => {
    expect(() => fill('{{#pr}}PR{{/pr}}', {})).toThrow('no value for the section {{#pr}}');
  });

  it('needs no value for a placeholder in a hidden section', () => {
    expect(fill('{{#pr}}PR {{url}}{{/pr}}', { pr: false })).toBe('');
  });

  it('throws on a value the template does not use', () => {
    expect(() => fill('Hello {{name}}.', { name: 'Ann', extra: 'x', more: 1 }, 'greeting')).toThrow('Template greeting: the template does not use extra, more');
  });

  it('throws on a section tag with no partner', () => {
    expect(() => fill('{{#pr}}PR', { pr: true })).toThrow('{{#pr}} has no matching tag');
    expect(() => fill('PR{{/pr}}', { pr: true })).toThrow('{{/pr}} has no matching tag');
  });
});

it.each([null, undefined, '', 0, false, Number.NaN])('leaves a section out for %p', (value) => {
  expect(fill('{{#one}}shown{{/one}}rest\n', { one: value })).toBe('rest');
});
