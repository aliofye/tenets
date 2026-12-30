import { imports } from './checks';
import { defineTenets } from './index';
import { style, typescript } from './packs';

const TOOLS = ['oxlint', 'oxfmt', 'knip', 'vitest', 'tsc'];

/** Tenets holds to its own tenets. */
export default defineTenets({
  packs: [typescript(), style()],
  folders: { shared: false },
  rules: {
    'architecture/every-failure-goes-somewhere': {
      ignores: {
        'packs/architecture/pack.ts': 'it is the example of that very tenet',
        'site/client/scenes.ts': 'the page shows what swallowing one looks like',
      },
    },
  },
  tenets: [
    {
      id: 'tenets/the-engine-holds-no-opinion',
      says: 'The engine and the checks know no tenet, no pack and no tool',
      why: 'What runs tenets has to work for tenets nobody has thought of yet',
      how: 'Give what it needs a place on `Pack`, `Tenet`, `Check` or `Tool`, in `engine/types.ts`, and read it there',
      check: imports({ files: ['engine', 'checks'], disallow: ['packs', 'tools', 'setup', 'cli'] }),
    },
    {
      id: 'tenets/the-engine-knows-no-check',
      says: 'The engine knows none of the ways to check',
      why: 'Each is one way among others, and a project can write its own',
      check: imports({ files: ['engine'], disallow: ['checks'] }),
    },
    {
      id: 'tenets/packs-use-what-everyone-can',
      says: 'A pack uses only the checks, the types and the tools that anyone can',
      why: 'A pack Tenets brings that needs a shortcut shows that nobody else could write it',
      check: imports({ files: ['packs'], disallow: ['engine', 'setup', 'cli'], allow: ['engine/types', 'engine/paths'] }),
    },
    ...TOOLS.map((tool) => ({
      id: `tenets/${tool}-can-be-replaced`,
      says: `Only tools/${tool}/ and the list of tools know ${tool}`,
      why: 'A better tool may take its place',
      how: `Keep what is about it in tools/${tool}/, and ask for its job elsewhere`,
      check: imports({ disallow: [`tools/${tool}`], ignores: [`tools/${tool}`, 'tools/index.ts'] }),
    })),
  ],
});
