import { expect, it } from 'bun:test';
import { projectOf } from '../engine/project';
import { madeUp } from '../engine/repo';
import { sharedBy } from './imports';

it('counts a shared module as used by whoever uses one that imports it', async () => {
  const files = {
    'shared/order.ts': "import { cents } from './cents';\n",
    'shared/cents.ts': "import { digits } from './digits';\n",
    'shared/digits.ts': "import { order } from './order';\n",
    'shared/alone.ts': '',
    'shared/list/index.ts': "export * from './one';\n",
    'shared/list/one.ts': '',
    'server/one.ts': "import { order } from '../shared/order';\nimport { one } from '../shared/list';\n",
    'web/one.ts': "import { order } from '../shared/order';\nimport { alone } from '../shared/alone';\nimport { one } from '../shared/list';\n",
  };
  const found = await sharedBy({ folder: 'shared', parts: ['server', 'web'] }).finds(projectOf(madeUp(files), { packs: [] }).repo);
  expect(found.map(({ file }) => file)).toEqual(['shared/alone.ts']);
});
