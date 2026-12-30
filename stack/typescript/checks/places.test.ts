import { describe, expect, it } from 'vitest';
import type { LayerRule } from '../../../core/types';
import { layerBreaks } from './imports';
import { apartRules, doorRules, isIn } from './places';

const broken = (rules: LayerRule[], files: Record<string, string>) =>
  layerBreaks(rules, Object.keys(files), (file) => files[file] ?? '').map((line) => line.split(':')[0]);

describe('a place', () => {
  it('stands for a folder and all in it, or a module with or without its ending', () => {
    expect(['server/store', 'server/store/db.ts', 'server/storefront/a.ts'].map((target) => isIn('server/store', target))).toEqual([true, true, false]);
    expect(['server/pick', 'server/pick.ts', 'server/picker.ts'].map((target) => isIn('server/pick.ts', target))).toEqual([true, true, false]);
  });

  it('takes * for one name and ** for any folders between', () => {
    expect(['server/chat/sessions/a.ts', 'server/a/b/sessions/c.ts'].map((target) => isIn('server/*/sessions', target))).toEqual([true, false]);
    expect(['server/oneText.ts', 'server/a/b/twoText.ts', 'server/a/text.ts'].map((target) => isIn('server/**/*Text.ts', target))).toEqual([true, true, false]);
  });
});

describe('a door', () => {
  const mail = { to: 'server/integrations/mail', from: ['server/pick.ts'], why: 'ask for a mailer' };

  it('lets in its own folder and those it names, and nobody else, types included', () => {
    expect(
      broken(doorRules([mail]), {
        'server/pick.ts': "import { mail } from './integrations/mail/client';",
        'server/integrations/mail/client.ts': "import { key } from './key';",
        'server/orders/ordersService.ts': "import type { Mail } from '../integrations/mail/client';",
      }),
    ).toEqual(['server/orders/ordersService.ts imports server/integrations/mail/client (types)']);
  });

  it('can close on some values of a package only', () => {
    const query = { to: 'sdk', taking: ['query'], from: ['server/*/sessions'], why: 'call a session' };
    expect(
      broken(doorRules([query]), {
        'server/chat/sessions/ask.ts': "import { query } from 'sdk';",
        'server/chat/one.ts': "import { query as run } from 'sdk';",
        'server/chat/two.ts': "import * as sdk from 'sdk';",
        'server/chat/three.ts': "import { type query, other } from 'sdk';",
      }),
    ).toEqual(['server/chat/one.ts imports sdk', 'server/chat/two.ts imports sdk']);
  });
});

it('two sides apart never import each other the way they say', () => {
  const sides = [{ folder: 'server/session', from: ['server/runs', 'server/types'], why: 'x' }];
  expect(
    broken(apartRules(sides), {
      'server/session/a.ts': "import type { Run } from '../types';\nimport { b } from './b';",
      'server/runs/a.ts': "import { b } from '../session/b';",
    }),
  ).toEqual(['server/session/a.ts imports server/types (types)']);
});
