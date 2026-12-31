# React on the web

The app is in `{web}/`, and `bun run dev:web` starts it:

| You are adding… | Put it in |
|---|---|
| A screen, or anything one feature uses | `{webFeatures}/<feature>/`: its components, hooks and tests |
| A component several features use | `{webComponents}/` |
| A helper without any drawing | `{webLib}/` |
| A call to the server | `{webApi}/`, one typed client that only hooks use |
| State that outlives a component | `{webStores}/`, or a feature's own `stores/` |
| The frame, the pages and what they all need | `{webFrame}/` |

Features are put together in `{webFrame}/`: one never imports another.
