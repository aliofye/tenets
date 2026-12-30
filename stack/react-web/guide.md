# React on the web

The app is in `web/`, and `bun run dev:web` starts it:

| You are adding… | Put it in |
|---|---|
| A screen, or anything one feature uses | `web/features/<feature>/`: its components, hooks and tests |
| A component several features use | `web/components/`, which imports no feature ✓ |
| A helper without any drawing | `web/lib/`, which imports no feature ✓ |
| A call to the server | `web/api/`, one typed client. Only hooks use it ✓ |
| The frame, the pages and what they all need | `web/app/` |

- **From `server/` it takes only the contract** ✓: types from `server/contracts/` or the API's own, with `import type`. The server is then free to change everything else.
- **Two features that need the same thing** don't import each other: it moves to `web/components/` or `web/lib/`.
- **Everything works from the keyboard,** and everything a person can press says what it does. Use the real element (`button`, `a`, `h2`) before a role.
