import { describe, expect, it } from 'bun:test';
import { leadsToReleases, sectionOf } from './changelogText';

describe('sectionOf', () => {
  it.each([
    ['## 1.2.0', 'its number'],
    ['## [1.2.0] - 2026-01-02', 'a link and a date'],
    ['## [v1.2.0](https://example.com/compare/v1.1.0...v1.2.0) (2026-01-02)', 'a link to what changed'],
    ['# Version 1.2.0: faster lists', 'words around it'],
    ['1.2.0 / 2026-01-02\n==================', 'a line beneath it'],
    ['**1.2.0**', 'bold type'],
    ['Version 1.2.0', 'no mark at all'],
    ['v1.2.0 (January 3, 2024)', 'a month in words'],
    ['## 1.2', 'no last zero'],
    ['  ## 1.2.0', 'spaces before it'],
    ['<h2>1.2.0</h2>', 'HTML'],
  ])('reads under %s, which has %s', (heading) => {
    expect(sectionOf(`# Changelog\n\n${heading}\n\n### Added\n\n- Lists.\n\n## 1.1.0\n\n- Older.\n`, '1.2.0')).toBe('### Added\n\n- Lists.');
  });

  it.each([
    '## 1.2.0',
    '## 1.2.0\n\n### Added\n\n[1.2.0]: https://example.com',
    'Since 1.2.0 there are lists.',
    '## 11.2.0\n\n- No.',
    '## 1.2.0-beta.1\n\n- No.',
  ])('finds nothing in %j', (text) => {
    expect(sectionOf(text, '1.2.0')).toBeUndefined();
  });

  it('takes no comment in an example for a heading', () => {
    expect(sectionOf('## 1.2.0\n\n```sh\n# 1.1.0 and older\nrun\n```\n\nThat is it.\n', '1.2.0')).toContain('That is it.');
  });

  it('reads one in another language, and with the line ends of Windows', () => {
    expect(sectionOf('## 1.2.0\r\n\r\n- 修复了错误\r\n', '1.2.0')).toBe('- 修复了错误');
  });

  it('takes a line between versions for no heading', () => {
    expect(sectionOf('## 1.2.0\n- Lists.\n- Pages.\n---\n## 1.1.0\n- Older.\n', '1.2.0')).toBe('- Lists.\n- Pages.\n---');
  });

  it('goes by the version of a heading, and not by the one its link compares with', () => {
    const text = '## [1.2.0](https://example.com/compare/v1.1.0...v1.2.0)\n\n- New.\n\n## [1.1.0](https://example.com/compare/v1.0.0...v1.1.0)\n\n- Older.\n';
    expect([sectionOf(text, '1.1.0'), sectionOf(text, '1.0.0')]).toEqual(['- Older.', undefined]);
  });

  it('reads a changelog that gives each version a line', () => {
    expect(sectionOf('| Version | What |\n| --- | --- |\n| 1.2.0 | Lists |\n| 1.1.0 | Older |\n', '1.2.0')).toBe('| 1.2.0 | Lists |');
  });

  it('reads what is not out yet', () => {
    expect(sectionOf('## [Unreleased]\n\n- Lists.\n\n## 1.1.0\n\n- Older.\n', 'unreleased')).toBe('- Lists.');
  });
});

it('takes a changelog for one at the host only when it has no section of its own', () => {
  const link = 'See https://example.com/orders/releases for what changed.\n';
  expect(leadsToReleases(`# Changelog\n\n${link}`)).toBe(true);
  expect(leadsToReleases(`# Changelog\n\n${link}\n## 1.0.0\n\n- Lists.\n`)).toBe(false);
});
