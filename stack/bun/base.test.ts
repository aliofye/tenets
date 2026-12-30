import { expect, it } from 'vitest';
import { layerBreaks } from '../typescript/checks/imports';
import { bun } from './base';

it('keeps what the server rests on from knowing what it does', () => {
  const files: Record<string, string> = {
    'server/orders/ordersService.ts': "import { db } from '../store/db';",
    'server/store/db.ts': "import { ordersService } from '../orders/ordersService';",
    'server/integrations/mail/send.ts': "import { orders } from '../../orders/list';",
    'server/contracts/orders.ts': "import { db } from '../store/db';",
  };
  const broken = layerBreaks(bun.layers ?? [], Object.keys(files), (file) => files[file] ?? '');
  expect(broken.map((line) => line.split(':')[0])).toEqual([
    'server/store/db.ts imports server/orders/ordersService',
    'server/integrations/mail/send.ts imports server/orders/list',
    'server/contracts/orders.ts imports server/store/db',
  ]);
});
