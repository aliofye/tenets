import { expect, it } from 'bun:test';
import { unsafeHtml } from './unsafeHtml';

it.each([
  ['<p dangerouslySetInnerHTML={{ __html: html }} />', 1],
  ['<p\n  dangerouslySetInnerHTML={{\n    __html: marked(text),\n  }}\n/>', 1],
  ['<p dangerouslySetInnerHTML={{\n  __html: DOMPurify.sanitize(marked(text)),\n}} />', 0],
  ['box.innerHTML = text;', 1],
  ["box.innerHTML = '';", 0],
  ["box.innerHTML = '<b>' + name + '</b>';", 1],
  [String.raw`<script dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />`, 0],
  [String.raw`<script dangerouslySetInnerHTML={{ __html: JSON.stringify({ a: 1 }).replaceAll('<', '\\u003c') }} />`, 0],
  ['<script dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />', 1],
  // Only the first, by what it already is, or with something after it.
  [String.raw`<script dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace('<', '\\u003c') }} />`, 1],
  [String.raw`<script dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\u003c') }} />`, 1],
  [String.raw`box.innerHTML = JSON.stringify(a).replace(/</g, '\\u003c') + name;`, 1],
  [String.raw`box.innerHTML = JSON.stringify(a) + name + text.replace(/</g, '\\u003c');`, 1],
  ['// Never write box.innerHTML = html', 0],
  ['if (box.innerHTML === text) stop();', 0],
  ["box.insertAdjacentHTML('beforeend', text);", 1],
])('%s may hold a script: %p', (source, times) => {
  expect(unsafeHtml(source)).toHaveLength(times);
});

it('says the right line below a comment', () => {
  expect(unsafeHtml('/* Two\n   lines */\n// One more\nbox.innerHTML = text;')).toEqual([4]);
});
