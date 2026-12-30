# Setting up: electrobun

Set up the web app and the server first: the desktop app opens their page.

1. Read https://electrobun.dev for how its newest version starts a project, and have its tool make one in a folder beside this project's. Take from it `electrobun.config.ts` and the main file, as `desktop/electrobun.config.ts` and `desktop/src/main.ts`, and delete the rest.
2. In the config, set the app's name and its identifier, which can't change once people have the app. Its main process starts at `src/main.ts`.
3. `desktop/src/main.ts`, in this order: look whether the app already answers at its address, start the server with `startTied` when it doesn't, wait until it answers, open the window on its address. In development the server is `bun run dev`. In a release it is the built app, which the build copies in beside it.
4. `package.json` script: `"build:desktop"`, a script in `scripts/` that builds the app, then runs Electrobun's build in `desktop/`.
5. `.gitignore`: what its build makes and downloads.
6. On a Mac, WebKit keeps each scrolled panel in memory after its page is left. `bunx tenets copy webkitFix` gives you the code that turns that off. In the build script, compile it with `clang -dynamiclib -fobjc-arc -framework WebKit`, and copy the result in beside the app. In `main.ts`, load it and call `fixWebKit` before the first window opens.
7. Measure in the same web view: `macWindow: { library: … }` under `perf` in `tenets.config.ts` (`bunx tenets setup performance`), with that library, `call: 'fixWebKit'`.
8. See it work: open the built app, quit it, then force quit it, and look that its server is gone both times.
