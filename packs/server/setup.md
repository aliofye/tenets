# Setting up: server

A server is one small file, so no tool makes it.

1. `bun add -d @types/bun` if it isn't there
2. `server/config.ts` reads the settings from the environment and checks them: for now `PORT`, or 3000. `server/main.ts` starts `Bun.serve` on it, and answers `GET /api/health` with `{ ok: true }`.
3. `package.json` scripts: `"dev": "bun --hot server/main.ts"`, and `"compile": "bun compile server/main.ts --outfile dist/server"`, which makes one program to ship. `bun compile` is experimental: `bun build --compile` is the settled way. `tsconfig.json`: `bun` is in `types`.
4. See it work: `bun run dev`, then open `/api/health`.

With a web app in the same project, the server serves its page too, so there is one thing to start and no proxy: `import page from '../web/index.html'`, then `routes: { '/api/*': api, '/*': page }`. Bun bundles it, and updates the page as you type.
