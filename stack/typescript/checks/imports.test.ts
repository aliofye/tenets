import { describe, expect, it } from 'vitest';
import { layerBreaks, serviceAreas } from './imports';

const RULES = [{ from: /^web\/components\//, never: /^web\/features\//, why: 'pass it in' }];
const files: Record<string, string> = {
  'web/components/One.tsx': "import { total } from '@/features/orders/total';",
  'web/components/Two.tsx': "import { total } from '../features/orders/total';",
};
const breaks = (exceptions: { file: string; imports: string; why: string }[]) =>
  layerBreaks(RULES, Object.keys(files), (file) => files[file] ?? '', exceptions);

describe('layerBreaks', () => {
  it('sees through the @/ short form', () => {
    expect(breaks([])).toEqual([
      'web/components/One.tsx imports web/features/orders/total: pass it in',
      'web/components/Two.tsx imports web/features/orders/total: pass it in',
    ]);
  });

  it('lets an exception past, and says when one is not needed', () => {
    const excuse = (file: string) => ({ file, imports: 'web/features/orders', why: 'until it moves' });
    expect(breaks([excuse('web/components/One.tsx'), excuse('web/components/Three.tsx')])).toEqual([
      'web/components/Two.tsx imports web/features/orders/total: pass it in',
      'web/components/Three.tsx needs no exception for web/features/orders any more: take it off the list in tenets.config.ts',
    ]);
  });
});

it('names the areas whose services a file calls', () => {
  const source =
    "import type { A } from '../../runs/runsService';\nimport { b } from '../../runs/runFilesService';\nimport { c } from '../../chat/chatService';";
  expect(serviceAreas('server/http/routes/runs.ts', source)).toEqual(['runs', 'chat']);
});
