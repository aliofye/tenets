# React on the web

The app is in `web/`, and `bun run dev:web` starts it:

- `web/app/` puts the app together: its frame, its pages and what they all need.
- `web/features/<feature>/` holds everything for one feature: its components, hooks and tests.
- `web/components/` holds components many features use, and `web/lib/` helpers without any drawing. Neither imports a feature.
- From `server/` it takes only types, with `import type`.

Everything can be used from the keyboard, and everything a person can press says what it does.
