# Setting up: shadcn

1. Set up the web app first. shadcn needs Tailwind and the `@/` alias: add `tailwindcss` and `bun-plugin-tailwind`, name the plugin in `bunfig.toml` as `plugins = ["bun-plugin-tailwind"]` under `[serve.static]`, and have `tsconfig.json` point `@/*` at `./web/*`. `bun build` takes the plugin from a script, not from `bunfig.toml`: write `scripts/build.ts` with `Bun.build`.
2. `bunx shadcn@latest init`, then check that `components.json` has `ui` and `hooks` as `@/components/ui`, so all it writes is in one folder.
3. Add a component when a screen needs it: `bunx shadcn@latest add button`
4. `bunx tenets add shadcn` again: now that its folder is known, the checks leave it alone.
