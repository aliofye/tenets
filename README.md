# Seed

My usual setup for a new project, planted with one command, and the checks that keep it good as it grows, whether a
person or an AI agent writes the code.

```sh
bunx github:aliofye/seed new my-app react-web bun
```

That makes `my-app` with a small app that runs, and everything around it: strict types, lint, formatting, tests, a layout
for the code, commit rules, git hooks and an `AGENTS.md`. Every check passes from the first commit.

In a project that exists, name what it is built with, at the top of the repo. Your files stay as they are, and your lint
and TypeScript configs get these rules under your own:

```sh
bunx github:aliofye/seed add react-web
```

Later, `bunx seed add bun` adds a small server beside it.

You need [Bun](https://bun.sh) and git. The project itself can use npm, pnpm or yarn.

## Stack

| Name | What you get |
|---|---|
| `typescript` | Strict types, lint, formatting, file names, layers, unused code and tests |
| `react` | Rules for components and hooks, wherever they are drawn |
| `react-web` | A React app for the browser, built with Vite, in `web/` |
| `react-native` | A React Native app for iOS and Android, built with Expo, in `mobile/` |
| `bun` | A server on Bun with Hono, in `server/` |
| `git` | Commit messages in one format, and hooks that run the checks (always included) |

Name as many as you like: each brings the ones it builds on, and `web/`, `mobile/`, `server/` and `shared/` fit together
in one repo.

## In a project

| Command | What it does |
|---|---|
| `bun run check` | Runs every check. A commit runs the quick ones, and a push all of them |
| `bun run format` | Lays out every file |
| `bun run guide` | Prints how code is written here, for each part of the project's stack |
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
  part.ts         its name, what it builds on, its checks and what its app needs
  guide.md        how to write code with it, for people and agents
  files/          files every project gets when it lacks them
  starter/        a small app for a new project
  lint.json       lint rules, for one that builds on typescript
```

```ts
export const go: Part = {
  name: 'go',
  about: 'A Go service',
  folder: import.meta.dirname,
  guards: () => [{ name: 'Go', keeps: 'The code is sound', command: ['go', 'vet', './...'] }],
};
```

List it in `stack/index.ts` and in the test that plants every starter (`core/plant.test.ts`). A project can also
have one of its own, straight in its `seed.config.ts`.

## Work on seed

```sh
bun install
git config core.hooksPath .githooks
bun run check
```

Seed keeps its own rules, and its tests plant a real project of every kind. To try a change in another project before
releasing it, run `bun pm pack` and set `SEED_FROM` to the file it makes. To release, raise the version in
`package.json`, commit, and push a tag of the same name, such as `v0.2.0`.

## License

[MIT](LICENSE)
