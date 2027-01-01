import { describe, expect, it } from 'bun:test';
import { projectOf } from '../engine/project';
import { madeUp } from '../engine/repo';
import type { Files, Folders } from '../engine/types';
import { apiFiles, importing, serverFiles } from './filesBy';

const repoOf = (files: Files, folders: Folders = {}) => projectOf(madeUp(files), { packs: [], folders }).repo;
const serverOf = (files: Files, folders?: Folders) => serverFiles(repoOf(files, folders)).toSorted();

it('knows the code of a server by what answers requests and what that imports, and no page', () => {
  const files = {
    'src/index.ts': "import { orders } from './orders';\nimport { App } from './App';\nimport type { Order } from './order';\nconst app = new Hono();\n",
    'src/orders.ts': "import { mail } from '../src/mail.js';\nimport { all } from '../lib/';\n",
    'src/orders/index.ts': '',
    'src/mail.ts': '',
    'src/order.ts': '',
    'src/App.tsx': '',
    'lib/index.ts': "export * from './two/index';\n",
    'lib/two/index.ts': '',
    'app/session.server.ts': '',
  };
  expect(serverOf(files)).toEqual(['app/session.server.ts', 'lib/index.ts', 'lib/two/index.ts', 'src/index.ts', 'src/mail.ts', 'src/orders.ts']);
  expect(apiFiles(repoOf(files))).toContain('src/order.ts');
});

describe('a server', () => {
  it.each([
    'Bun.serve<Data>({ fetch });',
    'Deno.serve((request) => answer(request));',
    "import { createServer } from 'node:http';",
    "import http from 'http';\nhttp.createServer(answer).listen(80);",
    'const app = express();',
    'const app = await NestFactory.create(AppModule);',
    'export async function POST(request: Request) {}',
    'export const GET = async () => {};',
    'export default {\n  async fetch(request) {},\n};',
    "'use server';",
  ])('is %s', (text) => {
    expect(serverOf({ 'any/where.ts': text })).toEqual(['any/where.ts']);
  });

  it.each([
    '// Ask one made with `new Hono()`.',
    'export const example = `Bun.serve({ fetch })`;',
    "export const example = 'const app = new Hono();';",
    "import { createServer } from 'vite';\nconst dev = await createServer({});",
    'export const orders = () => fetch(url);',
  ])('is not %s', (text) => {
    expect(serverOf({ 'any/where.ts': text })).toEqual([]);
  });
});

it('follows a package of a monorepo by its name, and the short forms each has', () => {
  const files = {
    'apps/api/tsconfig.json': '{ "compilerOptions": { "baseUrl": "src", "paths": { "@/*": ["*"] } } }',
    'apps/api/src/main.ts': "import { orders } from '@/orders';\nimport { db } from '@acme/db';\nimport { ids } from '@acme/db/ids';\nBun.serve({ fetch });\n",
    'apps/api/src/orders.ts': '',
    'packages/db/package.json': '{ "name": "@acme/db" }',
    'packages/db/src/index.ts': '',
    'packages/db/src/ids.ts': '',
  };
  expect(serverOf(files)).toEqual(['apps/api/src/main.ts', 'apps/api/src/orders.ts', 'packages/db/src/ids.ts', 'packages/db/src/index.ts']);
});

it('takes the folder a project calls its server too, where a job may be that no request reaches', () => {
  expect(serverOf({ 'backend/job.ts': '', 'lib/one.ts': '' }, { server: 'backend' })).toEqual(['backend/job.ts']);
});

it('knows a module by a package it imports', () => {
  expect(importing('mailer')(repoOf({ 'src/mail.ts': "import { send } from 'mailer/send';\n", 'src/one.ts': '' }))).toEqual(['src/mail.ts']);
});
