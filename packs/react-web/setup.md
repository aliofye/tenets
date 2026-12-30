# Setting up: react-web

Bun makes the app, serves it and builds it. Then its files move to where this project keeps them.

1. In the project's folder: `bun init --react web-new`
2. Install what `web-new/package.json` lists, with `bun add` and `bun add -d`. For tests, add `@testing-library/react` and `happy-dom` as dev packages.
3. Move what the app needs from `web-new/src/` into `web/`: `index.html`, the entry `frontend.tsx` as `web/main.tsx`, and the app as `web/app/App.tsx`. Leave the demo behind: its styles, pictures and server.
4. Adjust them:
   - `web/index.html`: the script is `./main.tsx`, and the title is the app's.
   - `web/main.tsx`: if the page has no `root`, throw instead of asserting with `!`.
   - `App` is a named export, and draws one heading for now.
   - `tsconfig.json`: `bun` and `react` are in `types`, `DOM` and `DOM.Iterable` in `lib`, and `jsx` is `react-jsx`.
   - `.gitignore`: add `dist`.
   - `package.json` scripts: `"dev:web": "bun ./web/index.html"` and `"build:web": "bun build ./web/index.html --outdir dist --minify --splitting"`. With a server in the same project, leave out `dev:web`: the server serves the page.
5. Write `web/app/App.test.tsx`, which draws the app and finds its heading. Start it with `// @vitest-environment happy-dom`, which `bun test` reads.
6. Delete `web-new/`.
7. See it work: `bun run build:web`, then `bun run dev:web`.
