import { expect, it } from 'bun:test';
import { projectOf } from '../engine/project';
import { madeUp } from '../engine/repo';
import { importing, serverFiles } from './filesBy';

const files = {
  'src/index.ts': "import { orders } from './orders';\nimport type { Page } from './page';\nconst app = new Hono();\n",
  'src/orders/index.ts': "import { mail } from '../mail.js';\n",
  'src/mail.ts': "import { send } from 'mailer/send';\n",
  'src/page.tsx': "import { useState } from 'react';\n",
  'app/session.server.ts': '',
};
const { repo } = projectOf(madeUp(files), { packs: [] });

it('knows the code of a server by what answers requests and what that imports, and no page', () => {
  expect(serverFiles(repo).toSorted()).toEqual(['app/session.server.ts', 'src/index.ts', 'src/mail.ts', 'src/orders/index.ts']);
});

it('knows a module by a package it imports', () => {
  expect(importing('mailer')(repo)).toEqual(['src/mail.ts']);
});
