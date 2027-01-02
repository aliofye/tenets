const MARKS: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };

export const escaped = (text: string): string => text.replaceAll(/[&<>"]/g, (mark) => MARKS[mark] ?? mark);

/** A sentence with its `code` as code. */
export const sentence = (text: string): string => escaped(text).replaceAll(/`(?<code>[^`]+)`/g, '<code>$<code></code>');

/** Code, with each line its author marked as wrong standing out. */
export const code = (text: string): string => {
  const lines = text.trimEnd().split('\n');
  return `<pre><code>${lines.map((line) => (line.includes('✗') ? `<mark>${escaped(line)}</mark>` : escaped(line))).join('\n')}</code></pre>`;
};

/** A command to copy. */
export const command = (text: string): string =>
  `<button class="command" type="button" data-copy="${escaped(text)}" aria-label="Copy: ${escaped(text)}"><code>${escaped(text)}</code><span aria-hidden="true">Copy</span></button>`;
