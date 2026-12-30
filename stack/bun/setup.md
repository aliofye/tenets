# Setting up: bun

A server is two small files, so no tool makes it.

1. `bun add hono`, and `bun add -d @types/bun` if it isn't there
2. `server/app.ts` exports `app`, a Hono app with one route, `GET /api/health`, that answers `{ ok: true }`.
3. `server/main.ts` serves it with `Bun.serve`, on `PORT` or 3000.
4. `server/app.test.ts` calls the route with `app.request()`.
5. `package.json` scripts: `"dev:server": "bun --watch server/main.ts"`. `tsconfig.json`: `bun` is in `types`.
6. See it work: `bun run dev:server`, then open `/api/health`.

With a web app in the same project, have Vite pass `/api` on to the server, under `server.proxy` in `vite.config.ts`: to `http://localhost:3000`, or the `PORT` it runs on.
