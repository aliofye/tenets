import { expect, it } from 'bun:test';
import { explained, guidesOf, listed, uncheckedGuide } from './guide';
import { projectOf } from './project';
import { madeUp } from './repo';
import type { Pack } from './types';

const pack: Pack = {
  name: 'http',
  about: 'The API',
  folders: { routes: 'server/routes' },
  tenets: [
    {
      id: 'http/thin',
      says: 'A route in {routes}/ is thin',
      why: 'It is only a way in',
      how: 'Call a service',
      sign: 'it is long',
      source: { name: 'Fowler', url: 'https://example.com' },
      check: { finds: () => [] },
      example: { '{routes}/a.ts': 'long(); // ✗' },
    },
    { id: 'http/kind', says: 'Errors are kind', why: 'People read them' },
  ],
};
const project = projectOf(madeUp({}), {
  packs: [pack],
  folders: { routes: 'src/api' },
  rules: { 'http/kind': { severity: 'off', reason: 'nobody reads them' } },
  tenets: [{ id: 'own/one', says: 'One', why: 'Two' }],
});

it('teaches the tenets a project holds to, with its own paths', () => {
  expect(guidesOf(project)).toEqual([
    { name: 'http', text: '# The API\n\n- **A route in src/api/ is thin.** ✓ It is only a way in. Call a service. *You broke it when it is long.* (Fowler)' },
    { name: 'project', text: '# What this project holds to itself\n\n- **One.** Two.' },
  ]);
});

it('explains one, with its example, and lists them all', () => {
  expect(explained(project, 'http/thin')).toContain('src/api/a.ts\n\n    long(); // ✗');
  expect(explained(project, 'http/thin')).toContain('Source: Fowler, https://example.com');
  expect(explained(project, 'http/kind')).toContain('Off here: nobody reads them');
  expect(listed(project)).toMatch(/✓ {2}http\/thin .*\n· {2}own\/one .*\n- {2}http\/kind .*\(off: nobody reads them\)/);
  expect(() => explained(project, 'http/none')).toThrow('There is no tenet http/none');
});

it('gives a reviewer only what no check sees, each with its id', () => {
  expect(uncheckedGuide(project)).toBe('- **One.** Two. [own/one]');
});
