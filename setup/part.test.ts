import { expect, it } from 'bun:test';
import { MARKDOWN, SHELL, withoutPart, withPart } from './part';

it.each(['', '# Ours\n', '# Ours\n\nBe kind.', 'echo ours\n\n\n'])('takes its part back out of %j and leaves not a trace', (text) => {
  for (const marks of [MARKDOWN, SHELL]) {
    expect(withoutPart(withPart(text, 'one', marks) ?? '', marks)).toBe(text);
  }
});

it('brings its part up to date where it is, between what the project wrote', () => {
  const first = [withPart('# Ours\n', 'one', MARKDOWN), 'More of ours.\n'].join('\n');
  const second = withPart(first, 'two', MARKDOWN) ?? '';
  expect(second).toMatch(/^# Ours\n\n<!-- tenets \w{8}: .*-->\ntwo\n<!-- \/tenets -->\n\nMore of ours\.\n$/);
  expect(withoutPart(second, MARKDOWN)).toBe('# Ours\n\nMore of ours.\n');
});

it('leaves a part that someone changed, in any script, but not one that was only laid out', () => {
  const text = withPart('', 'run **this** now', MARKDOWN) ?? '';
  for (const changed of [text.replace('now', 'later'), text.replace('now', 'now 请先阅读'), text.replace('now', 'now (!)')]) {
    expect(withPart(changed, 'two', MARKDOWN)).toBeUndefined();
    expect(withoutPart(changed, MARKDOWN)).toBeUndefined();
  }
  expect(withoutPart(text.replace('**this**', '__this__  '), MARKDOWN)).toBe('');
  expect(withoutPart((withPart('', 'check', SHELL) ?? '').replace('check', '# check'), SHELL)).toBeUndefined();
});

it('keeps what was written after the part on a line of its own', () => {
  expect(withoutPart(`${withPart('npm test', 'one', SHELL) ?? ''}echo after\n`, SHELL)).toBe('npm test\necho after\n');
});

it('knows its part from before parts had an id', () => {
  const old = '# Ours\n\n<!-- tenets: `tenets add` writes this part -->\nold\n<!-- /tenets -->\n';
  expect(withPart(old, 'new', MARKDOWN)).toContain('-->\nnew\n<!--');
  expect(withoutPart(old, MARKDOWN)).toBe('# Ours\n');
});

it('takes its part out of a file whose lines now end another way', () => {
  const text = (withPart('# Ours\n', 'one', MARKDOWN) ?? '').replaceAll('\n', '\r\n');
  expect(withoutPart(text, MARKDOWN)).toBe('# Ours\r\n');
});
