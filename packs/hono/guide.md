# Hono

The server's HTTP API is in `{http}/`.

| You are adding… | Put it in |
|---|---|
| A route | `{routes}/<area>.ts` |
| What every route shares: checks on requests, middleware, the shape of an error | `{http}/` |

`{http}/app.ts` puts the routes together, so a test can call them with `app.request()`, without a port.
