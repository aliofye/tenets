# Work on Tenets

```sh
bun install
git config core.hooksPath .githooks
bun check
```

[PRINCIPLES.md](PRINCIPLES.md) says what a change here is held to, and what wins when two aims conflict.

Tenets holds to its own tenets, and its tests plant real projects, which takes the network and about ten seconds.

## How it is built

| Folder | What is in it |
|---|---|
| `engine/` | What a tenet, a pack and a tool are, and what checks, teaches and explains them. It knows none of them by name |
| `checks/` | Ways to check, for any tenet to use |
| `packs/` | The tenets, a folder for each pack |
| `tools/` | The tools that do a job, a folder each, and the only place that says their name. Bun's own come first: another is here only for what Bun has no tool for, or cannot run, such as the tests of a project that has Vitest |
| `setup/` | What `new`, `add`, `link` and `update` do to a project |
| `helpers/` | Code a project can copy and own |
| `site/` | The web page, made from the packs by `bun run site`, into `site/dist` |

A pack uses only what anyone's pack can. If one needs a shortcut, the engine is missing something.

## Add a tenet

1. **Say it in one plain sentence,** without its full stop.
2. **Name its source,** after reading it: a standard, the tool's own docs, or the author who named the idea. When nobody says so, set `opinionated`. One that contradicts its source is wrong.
3. **Call it what the field calls it.** A tenet has the name of its paradigm or lint rule (`parse-dont-validate`, `no-floating-promises`), and an option the word ESLint or tsconfig has for it. Coin no term.
4. **Give the reason as what goes wrong without it.**
5. **Say how to keep it.** This is what a person or an agent reads when they have broken it.
6. **Check it if a check can tell.** It may stop a commit only for what it is sure of ([principle 3](PRINCIPLES.md)). When what it finds may be fine, set `severity: 'warn'`, and the review says where to look. `requires` does so by itself: what is nowhere in the code may be elsewhere. One that is mostly wrong teaches people to look away: leave it out, and use `sign` to say how to notice.
   Try it on projects nobody here wrote before it stops anyone.
   Set `review` to the files and the changed lines that put it in question, so it is asked about then and not every time. Keep `review` beside a check that sees only a part.
7. **Give an example,** with `✗` on each wrong line and a good line beside it. It is the test of the check.
8. **Say `{folder}` for a folder,** never its path, so it holds wherever a project keeps things.

## Add a pack

Make a folder in `packs/` and list it in `packs/index.ts`:

- `pack.ts`: its name, what it is about, what it needs, its folders and its tenets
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

Changed what a project can import? `bun run types` writes its types to `types/`, which are committed.

To try a change in another project first, run `bun pm pack` and set `TENETS_FROM` to the file it makes. A change people will notice goes under
`Unreleased` in `CHANGELOG.md` with the change itself. To release:

1. Give `Unreleased` the name of the version, and read it as someone who updates will: what breaks first, and what to do about it.
   What was both added and fixed since the last release is only added.
2. Raise the version in `package.json` and in the two commands of the README, and commit.
3. Push, wait for CI, and push a tag of the same name, such as `v0.4.0`. The push is stopped when the changelog says nothing of a tag on the last commit, and CI looks at every tag.

**No backwards compatibility.** Tenets is pre-alpha. Every change is made the way it should be, and breaks what it has to: no shims, no aliases, no deprecation periods, no code for old versions or old formats, and no default that protects someone who might still rely on the old one. `tenets update` takes a project to the newest version, breaking changes included, and migrates it.

When it takes out or renames a
pack, a tenet, an option or a command, say so in `setup/migrations.ts` too: `tenets update` then does it in each project. This repo is public: nothing private to a
project goes in it.
