import { expect, it } from 'vitest';
import { layerBreaks } from '../typescript/checks/imports';
import { apartRules, doorRules } from '../typescript/checks/places';
import { electrobun } from './base';

const { layers = [], doors = [], apart = [] } = electrobun;

it('keeps the window and the app from knowing each other', () => {
  const files: Record<string, string> = {
    'desktop/src/main.ts':
      "import { BrowserWindow } from 'electrobun/main';\nimport { limits } from '../../shared/limits';\nimport { app } from '../../server/http/app';",
    'web/features/orders/print.ts': "import { Utils } from 'electrobun/main';",
    'server/main.ts': "import { showWindow } from '../desktop/src/main';",
  };
  const broken = layerBreaks([...layers, ...doorRules(doors), ...apartRules(apart)], Object.keys(files), (file) => files[file] ?? '');
  expect(broken.map((line) => line.split(':')[0])).toEqual([
    'desktop/src/main.ts imports server/http/app',
    'web/features/orders/print.ts imports electrobun/main',
    'server/main.ts imports desktop/src/main',
  ]);
});
