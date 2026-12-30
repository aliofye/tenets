# Setting up: react-web

Vite makes the app, then its files move to where this project keeps them.

1. In the project's folder: `bunx create-vite@latest vite-new --template react-ts --no-interactive`
2. Install what `vite-new/package.json` lists, with `bun add` and `bun add -d`, except `oxlint` and `typescript`: Tenets brings those. For tests, add `@testing-library/react` and `happy-dom` as dev packages.
3. Move `index.html`, `vite.config.ts` and `public/` to the top of the project, and what the app needs from `src/` into `web/`: the entry as `web/main.ts`, the app as `web/app/App.tsx`. Leave the demo behind: its styles, pictures and icons, but for the favicon.
4. Adjust them:
   - `index.html`: the script is `/web/main.ts`, and the title is the app's.
   - `web/main.ts` holds no component, so it is `.ts` and uses `createElement`. If the page has no `root`, throw instead of asserting with `!`.
   - `App` is a named export, and draws one heading for now.
   - `tsconfig.json`: add `vite/client` to `types`, and `DOM` and `DOM.Iterable` to `lib` if there is one.
   - `.gitignore`: add what Vite's has and the project's lacks.
   - `package.json` scripts: `"dev:web": "vite"` and `"build:web": "vite build"`.
5. Write `web/app/App.test.tsx`, which draws the app and finds its heading. Start it with `// @vitest-environment happy-dom`.
6. Delete `vite-new/`.
7. See it work: `bun run build:web`, then `bun run dev:web`.
