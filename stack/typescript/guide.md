# TypeScript

- **Types:** strict, and a list item may be missing: handle it instead of asserting it away. No `any`.
- **Functions** are const arrow functions, at most 30 lines (40 in a `.tsx` file), with at most 4 parameters and little nesting.
- **Bindings** are `const`: a value that changes gets a new name, or comes from a `map`, a `reduce` or a small function.
- **Names** say what a value is, in at least 3 letters but for a few common ones (`id`, `to`, `ok`).
- **Files** hold at most 400 lines (300 for `.tsx`) and are camelCase. A test sits beside the one file it tests: `price.test.ts` for `price.ts`. Split a file by what it does, not by trimming it.
- **Errors** are never dropped in silence: show it, return it or log it.
- **Imports** are named, never default, and go one way: `shared/` holds code every side runs, and imports none of them.
- **The app never imports `@aliofye/tenets`** ✓: it must run without it. A helper comes in as code of your own, with `bunx tenets copy`.
- `tenets.config.ts` holds this project's own rules, such as which folders may import which.
