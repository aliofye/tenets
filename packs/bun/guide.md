# Bun server

The server is in `{server}/`, and `bun run dev:server` starts it. Use the parts the project needs, and add the others when it does:

| You are adding… | Put it in |
|---|---|
| A way in for requests | `{http}/`, and nowhere else |
| The work a request, a job or a command asks for | `{server}/<area>/<area>Service.ts`, which puts the reading, working out and writing together |
| A query or a table | `{store}/` |
| Anything that calls another service, a program or the system | `{integrations}/<system>/`, as functions named for what the app wants |
| A type the API sends or takes | `{contracts}/<area>.ts` |
| Code an app runs too | `{shared}/` |

`{server}/main.ts` starts the server, and does nothing else.
