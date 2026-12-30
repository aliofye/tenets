# Bun server

The server is in `server/`, built with Hono, and `bun run dev:server` starts it. Use the parts the project needs, and add the others when it does:

| You are adding… | Put it in |
|---|---|
| A route | `server/routes/<area>.ts`. It only translates HTTP: read and check the request, call one method of the area's service, answer |
| The work a route does | `server/<area>/<area>Service.ts`, which puts the reading, working out and writing together |
| A query or a table | `server/store/` |
| Anything that calls another service, a program or the system | `server/integrations/<system>/`, as functions named for what the app wants |
| A type the API sends or takes | `server/contracts/<area>.ts`, which imports nothing else of the server's ✓ |
| Code an app runs too | `shared/` |

- **A route never touches the store, an integration or the disk** ✓: its service does.
- **The store and the integrations know nothing of routes or services** ✓. They return plain data.
- **Check every input** with a schema where it comes in, path parameters too, and answer an invalid one with 400 and the first problem.
- **Errors have one shape**, built in one place. A request the app turns down throws with its status and reason; anything else is a fault, logged and answered 500 without its details.
- **Work nobody waits on** still needs its failure caught and logged. Long work that a page waits on is a job with an owner, a way to stop it and cleanup in a `finally`.
- `server/main.ts` starts the server and `server/app.ts` puts it together, so a test can call the routes without a port.
