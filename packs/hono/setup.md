# Setting up: hono

Set up the server first (`server`).

1. `bun add hono`
2. `server/http/app.ts` exports `app`, a Hono app with one route, `GET /api/health`, that answers `{ ok: true }`.
3. `server/main.ts` hands requests to it: `routes: { '/api/*': app.fetch }`, in place of what it answered before.
4. `server/http/app.test.ts` calls the route with `app.request()`.
5. See it work: `bun run dev`, then open `/api/health`.
