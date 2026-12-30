import { imports } from '../../checks';
import type { Pack, Tenet } from '../../engine/types';
import { typescript } from '../typescript/pack';

const tenets: Tenet[] = [
  {
    id: 'electrobun/the-page-is-a-web-page',
    says: 'The page is a web page, and works in a browser too',
    why: 'You can then test it there, and people can use it without the app',
    how: 'Never let it need the window to do its job. Only {desktop}/ knows Electrobun: ask the desktop app for what the window does, or do without',
    check: [
      imports({ disallow: ['electrobun'], ignores: ['{desktop}'] }),
      imports({ files: ['{server}', '{web}', '{shared}', '{mobile}'], disallow: ['{desktop}'] }),
    ],
    example: {
      '{desktop}/src/main.ts': "import { BrowserWindow } from 'electrobun/main';\n",
      '{web}/print.ts': "import { Utils } from 'electrobun/main'; // ✗\n",
      '{server}/main.ts': "import { show } from '../desktop/src/main'; // ✗\n",
    },
  },
  {
    id: 'electrobun/the-window-opens-an-address',
    says: 'The window knows the app by its address only',
    why: 'It runs the built app and opens its page, as a person could by hand, so either can change or break without the other',
    check: imports({ files: ['{desktop}'], disallow: ['{server}', '{web}'] }),
    example: { '{desktop}/src/main.ts': "import { app } from '../../server/http/app'; // ✗\nimport { limits } from '../../shared/limits';\n" },
  },
  {
    id: 'electrobun/the-server-ends-with-the-app',
    says: 'The server ends with the app, even one that is force quit',
    why: 'A `kill` as the app closes never runs when it crashes',
    how: 'Start it with `startTied` (`bunx tenets copy tied`)',
  },
  {
    id: 'electrobun/finder-has-no-terminal',
    says: "An app opened from Finder has none of the terminal's variables",
    why: 'Programs it runs are not found',
    how: "Read them with `terminalEnv` (`bunx tenets copy terminalEnv`), and don't make the window wait for them",
  },
  {
    id: 'electrobun/look-before-starting',
    says: 'Look before starting',
    why: 'The app may be up already, or another program may have its port, and the Dock icon clicked twice must not start two',
    how: "Ask the address who answers, and say so in a notification when it isn't yours",
  },
  {
    id: 'electrobun/links-out-open-outside',
    says: "Links out open in the person's browser, and only `http` and `https` ones",
    why: 'The window is for the app, and any other kind of link can start a program',
  },
  {
    id: 'electrobun/see-it-in-the-real-window',
    says: "Its web view is the system's, not Chrome",
    why: 'On a Mac that is WebKit, which draws, scrolls and leaks in its own ways',
    how: 'See changes in the real window, and measure there: `tenets perf` does with `macWindow`',
  },
  {
    id: 'electrobun/little-native-code',
    says: 'Native code does only what nothing else can, and the app opens when it fails',
    why: 'It breaks with updates of the system, which you do not choose',
  },
];

export const electrobun = (): Pack => ({
  name: 'electrobun',
  about: 'A desktop app with its own window, built with Electrobun',
  directory: import.meta.dirname,
  needs: [typescript()],
  detects: { packages: ['electrobun'], files: ['desktop/electrobun.config.ts', 'electrobun.config.ts'] },
  tenets,
});
