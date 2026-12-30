import { expect, it } from 'vitest';
import { layerBreaks } from '../typescript/checks/imports';
import { reactWeb } from './base';

const broken = (files: Record<string, string>) =>
  layerBreaks(reactWeb.layers ?? [], Object.keys(files), (file) => files[file] ?? '').map((line) => line.split(':')[0]);

it('keeps data out of components, and features out of what they share', () => {
  expect(
    broken({
      'web/features/orders/Orders.tsx': "import type { Order } from '../../api/orders';\nimport { useQuery } from '@tanstack/react-query';",
      'web/features/orders/useOrders.ts': "import { useQuery } from '@tanstack/react-query';\nimport { api } from '../../api/client';",
      'web/components/Price.tsx': "import { total } from '../features/orders/total';",
    }),
  ).toEqual(['web/features/orders/Orders.tsx imports @tanstack/react-query', 'web/components/Price.tsx imports web/features/orders/total']);
});
