# Setting up: drizzle

1. Set up the server first, and ask which database if the person hasn't said. Install what https://orm.drizzle.team/docs/get-started lists for it.
2. The schema is `server/store/schema.ts`. In `drizzle.config.ts`, `schema` points at it, and `out` is `./server/store/migrations`.
3. `package.json` scripts: `"db:generate": "drizzle-kit generate"`. Run it for the first migration.
4. `bunx tenets add drizzle` again: now that the migrations' folder is known, the checks leave it alone.
