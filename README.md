# Tenets

My usual setup for a new project, planted with one command, and the checks that keep it good as it grows, whether a
person or an AI agent writes the code.

```sh
bunx github:aliofye/tenets new my-app react-web hono
```

That makes `my-app` with everything but the app: strict types, lint, formatting, tests, commit rules, git hooks and an
`AGENTS.md`. Then open your agent there and say:

> Run `bunx tenets setup` and follow it

It prints which tool makes each part, such as Vite or Expo, and what to change after, so the app starts from that tool's
newest version. Tenets keeps no copy that could go stale. You can follow the steps yourself, too.

In a project that exists, name what it is built with, at the top of the repo. Your files stay as they are, and your lint
and TypeScript configs get these rules under your own:

```sh
bunx github:aliofye/tenets add react-web
```

It finds Hono, shadcn, Drizzle, Zod, Electrobun and the Claude Agent SDK by itself, and `bun run check` says when a project starts using one.

Later, `bunx tenets add hono` brings the rules for a server beside it, and `bunx tenets setup bun hono` how to make one.

You need [Bun](https://bun.sh) and git. The project itself can use npm, pnpm or yarn.

## What is whose

Tenets is a library: the rules, guides, checks, skills and tools stay in this package, so one update improves every project.

- **Your app never imports it** ✓. Take it away, and the app still builds and runs. Only `tenets.config.ts` and the tools' settings do.
- **It writes only what has to be in your repo:** small settings files, git hooks, a section of `AGENTS.md`, and links to its
  skills. They point back here, and an update changes nothing else.
- **It makes no app code.** Vite, Expo and the others do that, and a helper you copy is yours.

## Stack

| Name | What you get |
|---|---|
| `architecture` | How to split a codebase, for people and agents (always included) |
| `typescript` | Strict types, lint, formatting, file names, layers, unused code and tests, with the tools below |
| `react` | Rules for components and hooks, wherever they are drawn |
| `react-web` | A React app for the browser, built with Vite, in `web/` |
| `react-native` | A React Native app for iOS and Android, built with Expo, in `mobile/` |
| `bun` | A server on Bun, in `server/` |
| `hono` | The server's HTTP API, built with Hono, in `server/http/` |
| `shadcn` | shadcn's components stay as it wrote them: no lint, formatting or renaming |
| `drizzle` | Drizzle's migrations stay as it wrote them, and one that is out never changes |
| `zod` | Schemas that never drift from their types |
| `claude-agent` | Agents on the Claude Agent SDK: where sessions, tools and prompts live |
| `electrobun` | A desktop app built with Electrobun, in `desktop/`: a thin window on the app, which works without it |
| `performance` | `tenets perf`: budgets for loading, memory, CPU and what pages leave behind |
| `git` | Commit messages in one format, and hooks that run the checks (always included) |

Name as many as you like: each brings the ones it builds on, and `web/`, `mobile/`, `server/` and `shared/` fit together
in one repo.

## The tools

Each does one job, in a folder of its own, and nothing else in Tenets may say its name. A check sees to that.

| Job | Tool |
|---|---|
| Lint | `oxlint` |
| Formatting | `oxfmt` |
| Unused code | `knip` |
| Tests | `vitest` |

## What agents read

`AGENTS.md` gets a section that points at the guides of your stack: where code goes, how it is split, who decides what, and what to do when something fails. Claude Code loads them by itself, and other agents are told to open them. A rule marked ✓ in a guide is also a check, so an agent that misses it can't commit. An `AGENTS.md` you have keeps its words, and the guides stay in this package, so an update improves them everywhere.

What only your project knows goes in its own `docs/architecture.md`.

It also gets three skills, in `.agents/skills`, where most agent tools look, and linked from `.claude/skills` for Claude Code:

| Skill | What it does |
|---|---|
| `architect` | Decides where a change belongs and what shape it takes, before any code |
| `prototype` | Shows an idea in the real app fast, and builds it properly once you say yes |
| `review` | Has the work read by an agent that didn't write it, and fixes what holds up |

They are links to this package, so an update improves them too. One of your own by the same name stays yours.

## Helpers

Small pieces that are easy to get slightly wrong. `bunx tenets copy serial` puts one in your project with its test, and it is
your code from then on: change it as you like, and no update touches it.

| Name | What it does |
|---|---|
| `serial` | `serialQueue` and `coalescing`: work on the same thing runs one at a time |
| `background` | `inBackground`: work nobody waits on, whose failure is still logged |
| `refusal` | `Refusal`: a request turned down on purpose, with its reason and status |
| `fill` | `fill`: puts values in a prompt or message kept in a Markdown file |
| `exactly` | `exactly`: a Zod schema that must match its type, optional fields too |
| `tied` | `startTied`: runs a command that never outlives the app, even one that is force quit |
| `terminalEnv` | `terminalEnv`: the variables a person's terminal has, which an app opened from Finder lacks |
| `webkitFix` | Keeps a Mac window from holding on to every panel that was scrolled |

## In a project

| Command | What it does |
|---|---|
| `bun run check` | Runs every check. A commit runs the quick ones, and a push all of them |
| `bun run format` | Lays out every file |
| `bun run guide` | Prints how code is written here, for each part of the project's stack |
| `bunx tenets perf` | Runs the built app in a hidden browser, or the web view of a Mac app, and holds it to its budgets, with the `performance` part |
| `bunx tenets setup` | Prints which tools make the app, and what to change after |
| `bunx tenets copy` | Lists the helpers, and copies the one you name |
| `bunx tenets update` | Moves to the newest version of Tenets, and so to its newest rules and tools |

The project's small config files point at the ones in this package, so an update changes the rules without touching your
files. What the project decides for itself goes in `tenets.config.ts`:

```ts
import { defineTenets } from '@aliofye/tenets';

export default defineTenets({
  stack: ['react-web', 'hono'],
  // What has one way in. Nothing else imports it, or says its name.
  doors: [
    {
      to: 'server/integrations/stripe',
      from: ['server/payments/paymentsService.ts'],
      words: /stripe/i,
      why: 'we may change who takes payments: ask the payments service',
    },
  ],
  // What must be able to change without each other.
  apart: [{ folder: 'server/orders', from: ['server/marketing'], why: 'an order goes through whatever campaign is on' }],
  // Modules that only work things out, so they never read a file or the clock.
  pure: ['server/*/build', 'server/**/*Text.ts'],
  // Where long texts live, instead of inside the code.
  prompts: { folders: ['server/prompts'] },
  // Words for what is gone, and what to say now.
  retired: [{ words: /\bbasket\b/i, now: 'cart' }],
  // A file that may break an import rule. You hear when it no longer needs to.
  exceptions: [{ file: 'server/util/pdf.ts', imports: 'node:child_process', why: 'until the printer has its own folder' }],
});
```

Each of these is a law from the architecture guide, given this project's names. The reason you write is what a person or
an agent reads when they break it.

## Your own rules

A rule only this project needs goes under `rules`. It runs with every other check, and `bun run guide` tells agents of it:

```ts
rules: [
  {
    name: 'Money is counted in cents',
    why: 'a price kept as a fraction loses a cent somewhere: use the Cents type',
    covers: ['server', 'web'],
    except: { 'web/lib/money.ts': 'it turns cents into text' },
    finds: /\bparseFloat\(/,
  },
],
```

`finds` is a pattern to look for in each line, comments aside, or a function that takes the source and answers with the
lines that break the rule. Besides `rules`, `layers` takes import rules as patterns, for what `doors` and `apart` can't say,
and `guards` takes any command or function as a check of its own. A rule that a second project needs belongs in Tenets.

**Taking on a rule old code breaks:** list the files that still break it, and how often, under the rule's `still`. The count may
only go down, so new code follows the rule from the first day and the old code gets there bit by bit.

## Add to the stack

Each part of the stack is a folder in `stack/`, and nothing outside it knows how it works:

```
stack/go/
  base.ts         its name, what it builds on and its checks
  guide.md        how to write code with it, for people and agents
  setup.md        which tool makes it, and what to change after
  skills/         skills it brings for agents, a folder each
  files/          Tenets' own files, for every project that lacks them
  samples/        code with something wrong in each marked line, that lint has to find
```

```ts
export const go: Base = {
  name: 'go',
  about: 'A Go service',
  folder: import.meta.dirname,
  guards: () => [{ name: 'Go', keeps: 'The code is sound', command: ['go', 'vet', './...'] }],
};
```

Its lint rules go with the linter, in `stack/oxlint/rules/go.json`. List it in `stack/index.ts` and in the test that plants real projects (`core/plant.test.ts`). A project can also
have one of its own, straight in its `tenets.config.ts`.

## Change a tool

**To stay current,** run `bun run fresh`. It moves each tool to its newest version, one at a time, and runs the checks and
samples after each. One that breaks something goes back to the version it had, and you see what it broke.

**To replace one,** say the linter:

1. Make its folder beside the old one, with a `base.ts` that has the same `job`, and its command, settings and rules.
2. Name it in `TOOLS` in `stack/typescript/base.ts`, instead of the old one.
3. Run `bun run check`. The samples in `stack/*/samples` hold code with something wrong in each line marked `✗`, and the tests
   fail for each one the new tool misses, and for each good line it complains about.
4. Delete the old folder. Projects get the new tool with `bunx tenets update`. A comment in their code that turns one of the
   old linter's rules off is theirs to change.

## Work on Tenets

```sh
bun install
git config core.hooksPath .githooks
bun run check
```

Tenets keeps its own rules, and its tests plant a real project of every kind. To try a change in another project before
releasing it, run `bun pm pack` and set `TENETS_FROM` to the file it makes. To release, raise the version in
`package.json`, commit, and push a tag of the same name, such as `v0.3.1`.

## License

[MIT](LICENSE)
