import { expect, it } from 'bun:test';
import { KEY, secretFiles } from './leaks';

const BODY = 'x'.repeat(40);

it.each([
  [['-----BEGIN', 'RSA PRIVATE KEY-----'].join(' '), true],
  [`ghp_${BODY}`, true],
  [`npm_${BODY}`, true],
  ['npm_config_registry', false],
  ['-----BEGIN PUBLIC KEY-----', false],
  ['sk_test_123', false],
])('%s is a key: %p', (text, isKey) => {
  expect(KEY.test(text)).toBe(isKey);
});

const PRIVATE = ['-----BEGIN', 'PRIVATE KEY-----'].join(' ');
const FILES: Record<string, string> = {
  '.env': 'PORT=3000\nSTORAGE_KEY=abc',
  'apps/web/.env.local': 'DB_PASSWORD="abc"',
  'certs/server.key': PRIVATE,
  '.env.sample': `KEY=${['AKIA', 'IOSFODNN7EXAMPLE'].join('')}`,
  // None of these holds one.
  'apps/web/.env': 'VITE_APP_TITLE=Orders\nVITE_MAP_KEY=abc\nPORT=3000\nSTORAGE_KEY=\nMAIL_TOKEN=${CI_TOKEN}',
  '.env.example': 'STORAGE_KEY=your-key',
  '.env.example-e2e': 'STORAGE_KEY=your-key',
  'certs/public.pem': '-----BEGIN CERTIFICATE-----',
  'server/env.ts': PRIVATE,
};

it('finds the files that hold a secret, and says where without showing it', async () => {
  const repo = { files: Object.keys(FILES), read: (file: string) => FILES[file] ?? null } as Parameters<ReturnType<typeof secretFiles>['finds']>[0];
  const found = await secretFiles().finds(repo);
  expect(found.map(({ file, line }) => [file, line])).toEqual([
    ['.env', 2],
    ['apps/web/.env.local', 1],
    ['certs/server.key', 1],
    ['.env.sample', 1],
  ]);
  expect(JSON.stringify(found)).not.toContain('abc');
});
