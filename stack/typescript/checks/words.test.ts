import { expect, it } from 'vitest';
import { doorWords, retiredWords } from './words';

const FILES: Record<string, string> = {
  'server/runs/a.ts': "const host = 'mailbird.com';",
  'server/runs/b.ts':
    "// Mailbird today, another later\n/**\n * Mailbird's way.\n */\nconst url = 'https://x.test/a'; // see Mailbird\nconst Icon = MailbirdIcon;",
  'server/runs/a.test.ts': "const host = 'mailbird.com';",
  'server/integrations/mail/client.ts': "const host = 'mailbird.com';",
  'web/icons.ts': "const icon = 'mailbird';",
  'server/prompts/send.md': 'Send it with Mailbird, as [MB-123].',
  'server/prompts/ok.md': 'Hash it with SHA-1.',
};
const read = (file: string) => FILES[file] ?? '';
const firstLines = (found: string[]) => found.map((text) => text.split('\n')[0]);
const names = Object.keys(FILES);

it('finds the name of what is behind a door in code and prompts, but not in comments, tests or where it may be', () => {
  const door = { to: 'server/integrations/mail', words: /mailbird/i, promptWords: /\bMB-\d+/, from: [], spokenIn: ['web/icons.ts'], why: 'ask for the mailer' };
  const files = { code: names.filter((file) => !file.endsWith('.md')), prompts: names.filter((file) => file.endsWith('.md')) };
  expect(firstLines(doorWords([door], files, read))).toEqual([
    "server/runs/a.ts:1: const host = 'mailbird.com';",
    'server/runs/b.ts:6: const Icon = MailbirdIcon;',
    'server/prompts/send.md:1: Send it with Mailbird, as [MB-123].',
  ]);
});

it('finds retired words everywhere but where they may stay, and says what to say now', () => {
  expect(retiredWords([{ words: /SHA-1/, now: 'SHA-256' }], names, read)).toEqual(['server/prompts/ok.md:1: Hash it with SHA-1.\n  now: SHA-256']);
  expect(retiredWords([{ words: /SHA-1/, now: 'SHA-256', spokenIn: ['server/prompts'] }], names, read)).toEqual([]);
});
