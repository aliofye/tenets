# Setting up: shadcn

1. Set up the web app first. shadcn needs Tailwind and the `@/` alias: add `tailwindcss` and `bun-plugin-tailwind`, name the plugin in `bunfig.toml` as `plugins = ["bun-plugin-tailwind"]` under `[serve.static]`, and have `tsconfig.json` point `@/*` at `./web/*`. `bun build` takes the plugin from a script, not from `bunfig.toml`: write `scripts/build.ts` with `Bun.build`.
2. `shadcn init` asks questions, and knows only some frameworks. Do by hand what it does, as [Manual Installation](https://ui.shadcn.com/docs/installation/manual) shows: its packages, its styles in the app's stylesheet, `web/lib/utils.ts` and `components.json`. In `components.json`, `tailwind.css` is that stylesheet, and `ui` and `hooks` are both `@/components/ui`, so all it writes is in one folder.
3. Add a component when a screen needs it: `bunx shadcn@latest add button -y`
4. `bunx tenets add shadcn` again: now that its folder is known, the checks leave it alone.
