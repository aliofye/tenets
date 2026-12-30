# Setting up: server

A server is one small file, so no tool makes it.

1. `bun add -d @types/bun` if it isn't there
2. `server/main.ts` starts `Bun.serve`, on `PORT` or 3000, and answers `GET /api/health` with `{ ok: true }`.
3. `package.json` scripts: `"dev:server": "bun --watch server/main.ts"`. `tsconfig.json`: `bun` is in `types`.
4. See it work: `bun run dev:server`, then open `/api/health`.

With a web app in the same project, have Vite pass `/api` on to the server, under `server.proxy` in `vite.config.ts`: to `http://localhost:3000`, or the `PORT` it runs on.
