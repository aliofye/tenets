# Setting up: shadcn

1. Set up the web app first. shadcn needs Tailwind and the `@/` alias: follow https://ui.shadcn.com/docs/installation/vite for both, with `@/*` as `./web/*`.
2. `bunx shadcn@latest init`, then check that `components.json` has `ui` and `hooks` as `@/components/ui`, so all it writes is in one folder.
3. Add a component when a screen needs it: `bunx shadcn@latest add button`
4. `bunx tenets add shadcn` again: now that its folder is known, the checks leave it alone.
