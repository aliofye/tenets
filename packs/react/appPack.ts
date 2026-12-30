import { imports, importsIn } from '../../checks';
import { fileIn } from '../../engine/paths';
import type { Check, Folders, Tenet } from '../../engine/types';
import { FEATURES, PUBLISHED_INTERFACE } from '../sources';

/** The parts of an app built with React, by name: for `web`, `webFeatures` is `{web}/features`. */
export const appFolders = (app: 'web' | 'mobile'): Folders => ({
  [`${app}Features`]: `{${app}}/features`,
  [`${app}Components`]: `{${app}}/components`,
  [`${app}Lib`]: `{${app}}/lib`,
  [`${app}Api`]: `{${app}}/api`,
  [`${app}Frame`]: `{${app}}/app`,
});

type App = { pack: string; app: 'web' | 'mobile' };

const unidirectional = ({ pack, app }: App): Tenet => ({
  id: `${pack}/unidirectional-imports`,
  says: `Code flows one way, from shared to features to the app: {${app}Components}/ and {${app}Lib}/ import no feature, and no feature imports {${app}Frame}/`,
  why: 'Many features use what is shared, so one of them must not be able to break it for the rest',
  how: 'Pass in what they need, as props or arguments',
  source: FEATURES,
  check: [
    imports({ files: [`{${app}Components}`, `{${app}Lib}`], disallow: [`{${app}Features}`, `{${app}Frame}`] }),
    imports({ files: [`{${app}Features}`], disallow: [`{${app}Frame}`] }),
  ],
  example: {
    [`{${app}Components}/Price.tsx`]: "import { total } from '../features/orders/total'; // ✗\nimport { cents } from '../lib/cents';\n",
    [`{${app}Features}/orders/Orders.tsx`]: "import { router } from '../../app/router'; // ✗\nimport { cents } from '../../lib/cents';\n",
  },
});

/** A module in one feature that imports another. A feature is a folder right under one of `folders`. */
const crossFeature = (folder: string): Check => ({
  finds: (repo) =>
    repo.where([folder]).flatMap((features) => {
      const isFeature = fileIn([features]);
      const featureOf = (path: string) => path.slice(features.length + 1).split('/')[0];
      return repo.modules.filter(isFeature).flatMap((file) =>
        importsIn(repo, file)
          .filter(({ target }) => target.startsWith(`${features}/`) && featureOf(target) !== featureOf(file))
          .map(({ target, line, typeOnly }) => ({ file, line, says: `imports ${target}${typeOnly ? ' (types)' : ''}` })),
      );
    }),
});

const noCrossFeature = ({ pack, app }: App): Tenet => ({
  id: `${pack}/no-cross-feature-imports`,
  says: 'No feature imports another feature',
  why: 'Each can then change, or be deleted, without the others',
  how: `Put the features together in {${app}Frame}/, or move what both need to {${app}Components}/ or {${app}Lib}/`,
  source: [FEATURES, { name: 'Feature-Sliced Design, Import rule on layers', url: 'https://feature-sliced.design/docs/reference/layers' }],
  check: crossFeature(`{${app}Features}`),
  example: {
    [`{${app}Features}/orders/Orders.tsx`]: [
      "import { Avatar } from '../users/Avatar'; // ✗",
      "import type { User } from '../users/user'; // ✗ a type ties them too",
      "import { total } from './parts/total';",
      "import { cents } from '../../lib/cents';",
    ].join('\n'),
  },
});

const publishedInterface = ({ pack, app }: App): Tenet => ({
  id: `${pack}/published-interface`,
  says: 'From {server}/ the app takes only the types of its API',
  why: 'What is published is hard to change, and the server is free to change everything else',
  how: "Take types from {contracts}/ or the API's own, with `import type`",
  source: PUBLISHED_INTERFACE,
  check: imports({ files: [`{${app}}`], disallow: ['{server}'], allowTypeImports: ['{contracts}', '{http}/app'] }),
  example: {
    [`{${app}Api}/client.ts`]: [
      "import type { App } from '../../server/http/app';",
      "import type { Order } from '../../server/contracts/orders';",
      "import { limit } from '../../server/contracts/orders'; // ✗",
      "import type { Row } from '../../server/store/db'; // ✗",
    ].join('\n'),
  },
});

const noCrossApp = ({ pack, app }: App): Tenet => {
  const other = app === 'web' ? 'mobile' : 'web';
  return {
    id: `${pack}/no-cross-app-imports`,
    says: 'No app imports another app',
    why: 'Either can then change without the other',
    how: 'Move what both need to {shared}/',
    source: { name: 'Turborepo, Structuring a repository', url: 'https://turborepo.dev/docs/crafting-your-repository/structuring-a-repository' },
    check: imports({ files: [`{${app}}`], disallow: [`{${other}}`] }),
    example: { [`{${app}Lib}/price.ts`]: `import { price } from '../../${other}/lib/price'; // ✗\nimport { limit } from '../../shared/limits';\n` },
  };
};

/** What holds for an app built with React, wherever people use it. */
export const appTenets = (pack: string, app: 'web' | 'mobile'): Tenet[] =>
  [unidirectional, noCrossFeature, publishedInterface, noCrossApp].map((make) => make({ pack, app }));
