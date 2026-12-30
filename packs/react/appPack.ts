import { imports } from '../../checks';
import type { Folders, Tenet } from '../../engine/types';

/** The parts of an app built with React, by role: for `web`, `webFeatures` is `{web}/features`. */
export const appFolders = (app: 'web' | 'mobile'): Folders => ({
  [`${app}Features`]: `{${app}}/features`,
  [`${app}Components`]: `{${app}}/components`,
  [`${app}Lib`]: `{${app}}/lib`,
  [`${app}Api`]: `{${app}}/api`,
  [`${app}Frame`]: `{${app}}/app`,
});

type App = { pack: string; app: 'web' | 'mobile' };

const sharedParts = ({ pack, app }: App): Tenet => ({
  id: `${pack}/shared-parts-know-no-feature`,
  says: `{${app}Components}/ and {${app}Lib}/ import no feature`,
  why: 'Many features use them, so one of them must not be able to break it for the rest',
  how: 'Pass in what they need, as props or arguments',
  check: imports({ files: [`{${app}Components}`, `{${app}Lib}`], disallow: [`{${app}Features}`, `{${app}Frame}`] }),
  example: { [`{${app}Components}/Price.tsx`]: "import { total } from '../features/orders/total'; // ✗\nimport { cents } from '../lib/cents';\n" },
});

const onlyTheContract = ({ pack, app }: App): Tenet => ({
  id: `${pack}/only-the-contract`,
  says: 'From {server}/ the app takes only the contract',
  why: 'The server is then free to change everything else',
  how: "Take types from {contracts}/ or the API's own, with `import type`",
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

const meetInShared = ({ pack, app }: App): Tenet => {
  const other = app === 'web' ? 'mobile' : 'web';
  return {
    id: `${pack}/apps-meet-in-shared`,
    says: 'The web and mobile apps meet only in {shared}/',
    why: 'Either can then change without the other',
    check: imports({ files: [`{${app}}`], disallow: [`{${other}}`] }),
    example: { [`{${app}Lib}/price.ts`]: `import { price } from '../../${other}/lib/price'; // ✗\nimport { limit } from '../../shared/limits';\n` },
  };
};

const dataFromHooks = ({ pack, app }: App): Tenet => {
  const files = ['Features', 'Components', 'Frame'].map((part) => `{${app}${part}}/**/*.tsx`);
  return {
    id: `${pack}/data-comes-from-a-hook`,
    says: 'A component never sees the API client or the query library',
    why: 'What a component shows and where that comes from change for different reasons',
    how: 'Put its data and calls in a `use<Name>.ts` hook beside it',
    check: [
      imports({ files, disallow: [`{${app}Api}`], allowTypeImports: true }),
      imports({ files, disallow: ['@tanstack/react-query'], importNames: ['use*'] }), // A provider or a client is for the frame to set up.
    ],
    example: {
      [`{${app}Features}/orders/Orders.tsx`]: [
        "import type { Order } from '../../api/orders';",
        "import { useQuery } from '@tanstack/react-query'; // ✗",
        "import { client } from '../../api/client'; // ✗",
      ].join('\n'),
      [`{${app}Features}/orders/useOrders.ts`]: "import { useQuery } from '@tanstack/react-query';\nimport { client } from '../../api/client';\n",
      [`{${app}Frame}/App.tsx`]: "import { QueryClientProvider } from '@tanstack/react-query';\n",
    },
  };
};

/** What holds for an app built with React, wherever people use it. */
export const appTenets = (pack: string, app: 'web' | 'mobile'): Tenet[] =>
  [sharedParts, onlyTheContract, meetInShared, dataFromHooks].map((make) => make({ pack, app }));
