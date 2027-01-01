import { expect, it } from 'bun:test';
import { withEntry, withoutEntry } from './packageFile';

const PACKAGES = [
  '{\n  "name": "a",\n  "files": ["dist", "src"],\n  "scripts": { "x": "y" }\n}\n',
  '{\n\t"scripts": {\n\t\t"x": "y"\n\t},\n\t"name": "a"\n}',
  '{ "name": "a" }\n',
  '{\n    "name": "a",\n    "devDependencies": {\n        "zod": "4.0.0"\n    }\n}\n',
];

it.each(PACKAGES)('takes out of %j what it put in, and leaves not a trace', (text) => {
  const scripts = withEntry(withEntry(text, 'scripts', ['check', 'tenets "check"']), 'scripts', ['guide', 'tenets guide']);
  const made = withEntry(scripts, 'devDependencies', ['@aliofye/tenets', '1.0.0']);
  expect(JSON.parse(made)).toMatchObject({
    name: 'a',
    scripts: { check: 'tenets "check"', guide: 'tenets guide' },
    devDependencies: { '@aliofye/tenets': '1.0.0' },
  });
  const without = withoutEntry(withoutEntry(made, 'devDependencies', '@aliofye/tenets'), 'scripts', 'guide');
  expect(withoutEntry(without, 'scripts', 'check')).toBe(text);
});

it('changes an entry where it is, and takes out the first and the only one', () => {
  const text = '{\n  "scripts": {\n    "a": "1",\n    "b": "2"\n  }\n}\n';
  expect(withEntry(text, 'scripts', ['a', '3'])).toBe(text.replace('"1"', '"3"'));
  expect(withoutEntry(text, 'scripts', 'a')).toBe('{\n  "scripts": {\n    "b": "2"\n  }\n}\n');
  expect(withEntry('{\n  "scripts": {}\n}\n', 'scripts', ['a', '1'])).toBe('{\n  "scripts": {\n    "a": "1"\n  }\n}\n');
  expect(withoutEntry(text, 'scripts', 'c')).toBe(text);
});
