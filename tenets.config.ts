import { imports } from './checks';
import type { Check } from './engine/types';
import { defineTenets } from './index';
import { library, security, style, testing, typescript } from './packs';
import { PACKS } from './packs/all';

const TOOLS = ['bun', 'knip', 'stryker'];

/** Each tenet names who says so, or says that it is an opinion. One in an opinionated pack may do both. */
const sourced: Check = {
  finds: () =>
    Object.values(PACKS)
      .map((make) => make())
      .flatMap(({ name, tenets = [], opinionated = false }) =>
        tenets
          .filter((tenet) => !opinionated && (tenet.source === undefined) !== (tenet.opinionated === true))
          .map(({ id }) => ({ file: `packs/${name}/pack.ts`, says: `${id} needs a source or \`opinionated\`, and not both` })),
      ),
};

/** Tenets holds to its own tenets. */
export default defineTenets({
  // Its tests install real packages and start the real tools, as whoever uses it does.
  packs: [typescript(), style(), library(), security(), testing({ maxSeconds: 20 })],
  folders: { shared: false },
  rules: {
    'testing/mutation-testing': {
      severity: 'off',
      reason: 'its tests handle git and delete folders, so a bug put in on purpose could delete what is not theirs',
    },
    'architecture/parse-dont-validate': {
      ignores: {
        'packs/architecture/pack.ts': 'it is the example of that very tenet',
        perf: "it reads what the browser and Tenets' own window answer, and a budget that cannot be read fails",
        tools: 'it reads what the version of a tool that is pinned here answers, and the examples of the tenets try all of it',
      },
    },
    'architecture/structured-concurrency': {
      ignores: {
        'packs/architecture/designTenets.ts': 'it is the example of that very tenet',
        'site/client/rotator.ts': 'it turns for as long as the page is open',
      },
    },
    'testing/fast-tests': { severity: 'off', reason: 'the tests of a check start the real linter, and those of `tenets new` install real packages' },
    'security/password-storage': { ignores: { 'packs/security/pack.ts': 'it is the example of that very tenet' } },
    'security/server-side-request-forgery': { ignores: { 'packs/security/pack.ts': 'it is the example of that very tenet' } },
    'architecture/no-swallowed-errors': {
      ignores: {
        'packs/architecture/pack.ts': 'it is the example of that very tenet',
      },
    },
    'security/no-injection': { ignores: { 'packs/security/pack.ts': 'it is the example of that very tenet' } },
    'security/no-unsafe-html': { ignores: { 'packs/security/pack.ts': 'it is the example of that very tenet' } },
    'security/session-cookies': { ignores: { 'packs/security/pack.ts': 'it is the example of that very tenet' } },
    'security/no-hardcoded-secrets': { ignores: { 'packs/security/pack.ts': 'it is the example of that very tenet, with the key AWS made up for its docs' } },
  },
  tenets: [
    {
      id: 'tenets/cite-a-source',
      says: 'Every tenet of a pack names its source, or says it is an opinion',
      why: 'Tenets gathers what recognised experts and the authors of the tools say, and whoever reads one can look it up',
      how: 'Read the source before you name it, and give `source`. When nobody says so, set `opinionated`',
      check: sourced,
    },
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
      says: `Only tools/${tool}/ and the list of tools know the tools of ${tool}`,
      why: 'A better tool may take its place',
      how: `Keep what is about it in tools/${tool}/, and ask for its job elsewhere`,
      check: imports({ disallow: [`tools/${tool}`], ignores: [`tools/${tool}`, 'tools/index.ts'] }),
    })),
  ],
});
