# Work on Tenets

```sh
bun install
git config core.hooksPath .githooks
bun run check
```

Tenets holds to its own tenets, and its tests plant real projects, which takes the network and about half a minute.

## How it is built

| Folder | What is in it |
|---|---|
| `engine/` | What a tenet, a pack and a tool are, and what checks, teaches and explains them. It knows none of them by name |
| `checks/` | Ways to check, for any tenet to use |
| `packs/` | The tenets, a folder for each pack |
| `tools/` | The tools that do a job, a folder each, and the only place that says their name |
| `setup/` | What `new`, `add`, `link` and `update` do to a project |
| `perf/` | What `tenets perf` measures |
| `helpers/` | Code a project can copy and own |
| `site/` | The web page, made from the packs by `bun run site`, into `site/dist` |

A pack uses only what anyone's pack can. If one needs a shortcut, the engine is missing something.

## Add a tenet

1. **Say it as what holds when it is kept,** in one plain sentence without its full stop: "Every promise has someone waiting for it", not "No floating promises".
2. **Give the reason as what goes wrong without it.** If you can't, it is a taste, and belongs in `style` or in your own project.
3. **Say how to keep it.** This is what a person or an agent reads when they have broken it.
4. **Check it if a check can tell.** One that is often wrong teaches people to look away: leave it taught, and use `sign` to say how to notice.
5. **Give an example,** with `✗` on each wrong line and a good line beside it. It is the test of the check.
6. **Say `{role}` for a place,** never a path, so it holds wherever a project keeps things.

A new tenet that finds things in working projects starts with `advice: true`, and becomes a check in the next version that may break things.

## Add a pack

Make a folder in `packs/` and list it in `packs/index.ts`:

- `pack.ts`: its name, what it is about, what it needs, its places and its tenets
- `guide.md`: where things go, and anything that is no tenet
- `setup.md`: which tool makes it, and what to change after. Keep nothing here that a tool can make
- `skills/`: skills for agents, a folder each
- `files/`: for projects that lack them, ending in `.txt`, so no tool takes them for this repo's own

## Keep the tools current

`bun run fresh` moves each tool to its newest version, one at a time, and runs the checks after each. One that breaks something
goes back, and you see what it broke.

**To replace one,** make its folder in `tools/`, with a `tool.ts` that has the same `job`, and name it in `tools/index.ts`. The
examples fail for each thing the new tool misses, and for each good line it complains about. Then delete the old folder.

## Release

To try a change in another project first, run `bun pm pack` and set `TENETS_FROM` to the file it makes. To release, raise the
version in `package.json`, commit, and push a tag of the same name, such as `v0.4.0`. This repo is public: nothing private to a
project goes in it.
