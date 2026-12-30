import { expect, it } from 'bun:test';
import { code, sentence } from './html';

it('keeps code in a sentence as code, and markup as text', () => {
  expect(sentence('A `<Name>` & more')).toBe('A <code>&lt;Name&gt;</code> &amp; more');
});

it('marks each wrong line, and only those', () => {
  expect(code('let one; // ✗\nconst two = 2;\n')).toBe('<pre><code><mark>let one; // ✗</mark>\nconst two = 2;</code></pre>');
});
