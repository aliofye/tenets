# Hono

The server's HTTP API is in `server/http/`, and nothing else in the server knows of Hono ✓.

| You are adding… | Put it in |
|---|---|
| A route | `server/http/routes/<area>.ts` |
| What every route shares: checks on requests, middleware, the shape of an error | `server/http/` |

- **A route only translates HTTP** ✓: check the request, call one method of one area's service, answer, in at most 8 statements. Then a job, a test or a command can ask for the same work without pretending to be a browser. A route that needs two areas has found a missing service.
- **Beneath `server/http/`, nothing knows of HTTP** ✓. To turn a request down, throw a `Refusal` (`bunx tenets copy refusal`) with its reason and status. Anything else thrown is a fault: logged, and answered 500 without its details.
- **Errors have one shape,** built in one place with `onError`, so the apps read them in one place.
- **Chain the routes of an area** in one expression, so that its type holds them all. The apps get a typed client from it with `hc`, in `web/api/` or `mobile/api/` ✓, and take only the type from the server.
- `server/http/app.ts` puts the routes together, so a test can call them with `app.request()`, without a port.
