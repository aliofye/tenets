# Bun server

The server is in `server/`, built with Hono, and `bun run dev:server` starts it:

- `server/main.ts` starts it, and `server/app.ts` holds its routes, so a test can call them without a port.
- A route only translates HTTP: it reads the request, calls the code that does the work and answers.
- Code that reaches outside (a database, another service, the system) stays in modules of its own, so the rest can be tested without it.
