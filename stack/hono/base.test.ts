import { expect, it } from 'vitest';
import { bun } from '../bun/base';
import { layerBreaks } from '../typescript/checks/imports';
import { hono } from './base';

const broken = (files: Record<string, string>) =>
  layerBreaks([...(bun.layers ?? []), ...(hono.layers ?? [])], Object.keys(files), (file) => files[file] ?? '').map((line) => line.split(':')[0]);

it('keeps routes to HTTP, and what they rest on from knowing them', () => {
  expect(
    broken({
      'server/http/routes/orders.ts': "import { ordersService } from '../../orders/ordersService';\nimport { db } from '../../store/db';",
      'server/orders/ordersService.ts': "import { db } from '../store/db';",
      'server/store/db.ts': "import { ordersService } from '../orders/ordersService';",
      'server/contracts/orders.ts': "import { db } from '../store/db';",
    }),
  ).toEqual([
    'server/http/routes/orders.ts imports server/store/db',
    'server/store/db.ts imports server/orders/ordersService',
    'server/contracts/orders.ts imports server/store/db',
  ]);
});
