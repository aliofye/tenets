# Bun server

The server is in `server/`, and `bun run dev:server` starts it. Use the parts the project needs, and add the others when it does:

| You are adding… | Put it in |
|---|---|
| A way in for requests | `server/http/`, and nowhere else |
| The work a request, a job or a command asks for | `server/<area>/<area>Service.ts`, which puts the reading, working out and writing together |
| A query or a table | `server/store/` |
| Anything that calls another service, a program or the system | `server/integrations/<system>/`, as functions named for what the app wants |
| A type the API sends or takes | `server/contracts/<area>.ts`, which imports nothing else of the server's ✓ |
| Code an app runs too | `shared/` |

- **The store and the integrations return plain data** ✓ and know no service. Only `server/integrations/` runs other programs ✓, one folder for each.
- **Two at once on the same thing** take turns, through `serialQueue` or `coalescing` (`bunx tenets copy serial`), when one step in the database can't do it.
- **Work nobody waits on** still has its failure caught and logged: one that escapes stops the whole server, so `void` is refused ✓: hand it to `inBackground` (`bunx tenets copy background`). Long work that a page waits on is a job, with an owner, a way to stop it and cleanup in a `finally`.
- `server/main.ts` starts the server, and does nothing else.
