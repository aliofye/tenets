# Seed

My usual setup for a new project, planted with one command, and the checks that keep it good as it grows, whether a
person or an AI agent writes the code.

```sh
bunx github:aliofye/seed new my-app react-web bun
```

That makes `my-app` with everything but the app: strict types, lint, formatting, tests, commit rules, git hooks and an
`AGENTS.md`. Then open your agent there and say:

> Run `bunx seed setup` and follow it

It prints which tool makes each part, such as Vite or Expo, and what to change after, so the app starts from that tool's
newest version. Seed keeps no copy that could go stale. You can follow the steps yourself, too.

In a project that exists, name what it is built with, at the top of the repo. Your files stay as they are, and your lint
and TypeScript configs get these rules under your own:

```sh
bunx github:aliofye/seed add react-web
```

It finds shadcn and Drizzle by itself, and `bun run check` says when a project starts using one.

Later, `bunx seed add bun` brings the rules for a server beside it, and `bunx seed setup bun` how to make one.

You need [Bun](https://bun.sh) and git. The project itself can use npm, pnpm or yarn.

## Stack

| Name | What you get |
|---|---|
| `architecture` | How to split a codebase, for people and agents (always included) |
| `typescript` | Strict types, lint, formatting, file names, layers, unused code and tests |
| `react` | Rules for components and hooks, wherever they are drawn |
| `react-web` | A React app for the browser, built with Vite, in `web/` |
| `react-native` | A React Native app for iOS and Android, built with Expo, in `mobile/` |
| `bun` | A server on Bun with Hono, in `server/` |
| `shadcn` | shadcn's components stay as it wrote them: no lint, formatting or renaming |
| `drizzle` | Drizzle's migrations stay as it wrote them, and one that is out never changes |
| `git` | Commit messages in one format, and hooks that run the checks (always included) |

Name as many as you like: each brings the ones it builds on, and `web/`, `mobile/`, `server/` and `shared/` fit together
in one repo.

## What agents read

`AGENTS.md` gets a section that points at the guides of your stack: where code goes, how it is split, who decides what, and what to do when something fails. Claude Code loads them by itself, and other agents are told to open them. A rule marked ✓ in a guide is also a check, so an agent that misses it can't commit. An `AGENTS.md` you have keeps its words, and the guides stay in this package, so an update improves them everywhere.

What only your project knows goes in its own `docs/architecture.md`.

## In a project

| Command | What it does |
|---|---|
| `bun run check` | Runs every check. A commit runs the quick ones, and a push all of them |
| `bun run format` | Lays out every file |
| `bun run guide` | Prints how code is written here, for each part of the project's stack |
| `bunx seed setup` | Prints which tools make the app, and what to change after |
| `bunx seed update` | Moves to the newest version of seed, and so to its newest rules |

The project's small config files point at the ones in this package, so an update changes the rules without touching your
files. What the project decides for itself goes in `seed.config.ts`:

```ts
import { defineSeed } from '@aliofye/seed';

export default defineSeed({
  stack: ['react-web', 'bun'],
  // Pages whose names the router decides.
  names: { free: /^web\/routes\// },
  // Which folders may import which.
  layers: [{ from: /^server\/routes\//, never: /^server\/store\//, why: 'a route calls a service, which reads the store' }],
  // Checks only this project has.
  guards: [{ name: 'Migrations', keeps: 'The database matches its schema', command: ['drizzle-kit', 'check'] }],
});
```

**Taking on a rule old code breaks:** list the files that still break it, and how often, under `still`. The count may
only go down, so new code follows the rule from the first day and the old code gets there bit by bit.

## Add to the stack

Each part of the stack is a folder in `stack/`, and nothing outside it knows how it works:

```
stack/go/
  base.ts         its name, what it builds on and its checks
  guide.md        how to write code with it, for people and agents
  setup.md        which tool makes it, and what to change after
  files/          seed's own files, for every project that lacks them
  lint.json       lint rules, for one that builds on typescript
```

```ts
export const go: Base = {
  name: 'go',
  about: 'A Go service',
  folder: import.meta.dirname,
  guards: () => [{ name: 'Go', keeps: 'The code is sound', command: ['go', 'vet', './...'] }],
};
```

List it in `stack/index.ts` and in the test that plants real projects (`core/plant.test.ts`). A project can also
have one of its own, straight in its `seed.config.ts`.

## Work on seed

```sh
bun install
git config core.hooksPath .githooks
bun run check
```

Seed keeps its own rules, and its tests plant a real project of every kind. To try a change in another project before
releasing it, run `bun pm pack` and set `SEED_FROM` to the file it makes. To release, raise the version in
`package.json`, commit, and push a tag of the same name, such as `v0.3.0`.

## License

[MIT](LICENSE)
