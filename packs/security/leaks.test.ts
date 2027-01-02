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
  'apps/pin/.env': 'ADMIN_PASSWORD=12345',
  'certs/server.key': PRIVATE,
  '.env.sample': `KEY=${['AKIA', 'IOSFODNN7EXAMPLE'].join('')}`,
  // None of these holds one.
  'apps/api/.env':
    'MAX_TOKENS=4096\nTOKEN_TTL=15m\nPASSWORD_MIN_LENGTH=12\nSESSION_TOKEN_EXPIRES_IN="3600"\nTOKENS_PER_MINUTE=10_000\nREFRESH_TOKEN_TTL=1h30m\nPASSWORD_RESET_TIMEOUT=60',
  'apps/web/.env': 'VITE_APP_TITLE=Orders\nVITE_MAP_KEY=abc\nPORT=3000\nSTORAGE_KEY=\nMAIL_TOKEN=${CI_TOKEN}',
  '.env.example': 'STORAGE_KEY=your-key',
  '.env.example-e2e': 'STORAGE_KEY=your-key',
  'certs/public.pem': '-----BEGIN CERTIFICATE-----',
  'server/env.ts': PRIVATE,
};

it.each(['API_TOKENS=8347239847abcdef', 'ACCESS_TOKENS="123456789012"', 'MAX_MIND_LICENSE_KEY=123456', 'MAX_BOT_TOKEN=12345', 'TOKEN_TTL=8347239847abcdef'])(
  '%s is a secret, whatever its name counts',
  async (line) => {
    const repo = { files: ['.env'], read: () => line } as unknown as Parameters<ReturnType<typeof secretFiles>['finds']>[0];
    expect(await secretFiles().finds(repo)).toHaveLength(1);
  },
);

it('finds the files that hold a secret, and says where without showing it', async () => {
  const repo = { files: Object.keys(FILES), read: (file: string) => FILES[file] ?? null } as Parameters<ReturnType<typeof secretFiles>['finds']>[0];
  const found = await secretFiles().finds(repo);
  expect(found.map(({ file, line }) => [file, line])).toEqual([
    ['.env', 2],
    ['apps/web/.env.local', 1],
    ['apps/pin/.env', 1],
    ['certs/server.key', 1],
    ['.env.sample', 1],
  ]);
  expect(JSON.stringify(found)).not.toContain('abc');
});
