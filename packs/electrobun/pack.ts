import { imports, lines, requires } from '../../checks';
import type { Pack, Tenet } from '../../engine/types';
import { typescript } from '../typescript/pack';

const tenets: Tenet[] = [
  {
    id: 'electrobun/web-first',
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
    id: 'electrobun/thin-shell',
    says: 'The window knows the app by its address only',
    why: 'It runs the built app and opens its page, as a person could by hand, so either can change or break without the other',
    check: imports({ files: ['{desktop}'], disallow: ['{server}', '{web}'] }),
    example: { '{desktop}/src/main.ts': "import { app } from '../../server/http/app'; // ✗\nimport { limits } from '../../shared/limits';\n" },
  },
  {
    id: 'electrobun/no-orphan-processes',
    says: 'The server ends with the app, even one that is force quit',
    why: 'A `kill` as the app closes never runs when it crashes',
    how: 'Start it with `startTied` (`bunx tenets copy tied`)',
    check: requires({
      when: { pattern: /(?<!\bawait\s+(?:Bun\.)?)\bspawn\(/, files: ['{desktop}'] },
      needs: { pattern: /\bstartTied\b/, files: ['{desktop}'] },
      says: 'starts a program that may outlive the app',
    }),
    review: { files: ['{desktop}'], changes: /spawn|kill|exit/i },
    example: { '{desktop}/src/main.ts': "Bun.spawn(['app']); // ✗\n" },
  },
  {
    id: 'electrobun/shell-environment',
    says: "An app opened from Finder has none of the terminal's variables",
    why: 'Programs it runs are not found',
    how: "Read them with `terminalEnv` (`bunx tenets copy terminalEnv`), and don't make the window wait for them",
    check: requires({
      when: { pattern: /\bspawn\(/, files: ['{desktop}'] },
      needs: { pattern: /\bterminalEnv\b/, files: ['{desktop}'] },
      says: 'runs a program without the variables of a terminal',
    }),
    example: { '{desktop}/src/main.ts': "Bun.spawn(['app']); // ✗\n" },
  },
  {
    id: 'electrobun/single-instance',
    says: 'Only one instance of the app runs',
    why: 'The app may be up already, or another program may have its port, and the Dock icon clicked twice must not start two',
    how: "Ask the address who answers, and say so in a notification when it isn't yours",
    review: { files: ['{desktop}'], changes: /port|listen|fetch|BrowserWindow|instance/i },
  },
  {
    id: 'electrobun/open-external-links',
    source: { name: 'Electron, Security: shell.openExternal', url: 'https://www.electronjs.org/docs/latest/tutorial/security' },
    says: "Links out open in the person's browser, and only `http` and `https` ones",
    why: 'The window is for the app, and any other kind of link can start a program',
    how: 'Parse the address and look at its `protocol` before `openExternal`',
    check: lines({
      pattern: (source) =>
        /https\?:|\bprotocol\b|['"]https?:/.test(source)
          ? []
          : source.split('\n').flatMap((line, index) => (/\bopenExternal\((?!\s*[A-Z][A-Z_]+\))/.test(line) ? [index + 1] : [])),
      files: ['{desktop}'],
    }),
    review: { files: ['{desktop}', '{web}'], changes: /openExternal|_blank|new-window|will-navigate/ },
    example: {
      '{desktop}/src/links.ts': 'export const open = (url: string) => Utils.openExternal(url); // ✗\n',
      '{desktop}/src/safe.ts':
        "export const open = (url: string) => {\n  if (['http:', 'https:'].includes(new URL(url).protocol)) Utils.openExternal(url);\n};\n",
    },
  },
  {
    id: 'electrobun/test-in-the-system-web-view',
    says: "Its web view is the system's, not Chrome",
    why: 'On a Mac that is WebKit, which draws, scrolls and leaks in its own ways',
    how: 'See changes in the real window, and measure there: `tenets perf` does with `macWindow`',
    review: { files: ['{web}', '{desktop}'], changes: /scroll|overflow|animat|video|canvas|webkit|sticky/i },
  },
  {
    id: 'electrobun/minimal-native-code',
    says: 'Native code does only what nothing else can, and the app opens when it fails',
    why: 'It breaks with updates of the system, which you do not choose',
    review: { files: ['{desktop}/**/*.m', '{desktop}/**/*.mm', '{desktop}/**/*.swift', '{desktop}/**/*.zig'] },
  },
];

export const electrobun = (): Pack => ({
  name: 'electrobun',
  about: 'A desktop app with its own window, built with Electrobun: what one team learned',
  opinionated: true,
  directory: import.meta.dirname,
  needs: [typescript()],
  detects: { packages: ['electrobun'], files: ['desktop/electrobun.config.ts', 'electrobun.config.ts'] },
  tenets,
});
