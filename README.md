<h1><img src="site/logo.svg" alt="Tenets" width="300"></h1>

> [!WARNING]
> **Tenets is pre-alpha. Do not use it in production.** Any version may break what the last one did, and an update may turn a green
> check red. There is no backwards compatibility: `bunx tenets update` takes you to the newest version, breaking changes included,
> and migrates your project to it. Pin the version you use, and read the [changelog](CHANGELOG.md) before you take the next.

Tenets is for people who build with AI agents. It keeps the code easy to change, so the tenth feature is as easy to add as the
first: what recognised experts and the authors of your tools say good code is, taught to whoever writes it and checked as it
grows. [Its principles](PRINCIPLES.md) say what it will and won't do.

A **tenet** is one sentence about good code, with its reason: "A route only translates HTTP", because then a job or a test can
ask for the same work without pretending to be a browser. You write it once. People and coding agents read it before they
write, a check stops the commit that breaks it and says why, and its example proves the check.

Each tenet names its **source**: a standard, a tool's own docs, or the author who named the idea. One that nobody else says is marked as an opinion. A new
project starts with the opinions that help, and you can turn off each of them. In a project you have, they wait for you to ask.

Tenets come in **packs**, for TypeScript, React, Hono and more. Take the ones you believe in, leave out what you don't, and add
your own.

## Start

You need [Bun](https://bun.sh) 1.5 or newer, and git. The project itself can use npm, pnpm or yarn.

```sh
bunx github:aliofye/tenets#v0.15.1 new my-app react-web hono
```

That makes `my-app` with everything but the app (name no packs for plain TypeScript): types, lint, formatting, tests, git hooks and guides for agents. It also gets four packs for any stack: `structure`, `style`, `testing` and `security`. Take out of `tenets.config.ts` what you don't want. For the app itself, run `bunx tenets setup` there and follow what it says, or have your agent do so.

**In a project you have,** your own files and settings stay as they are, and so does your layout. Tenets never asks where you keep things:

```sh
bunx github:aliofye/tenets#v0.15.1 add react-web hono
```

Is too much broken at once? `bunx tenets baseline` lets past what is there today, in `tenets.baseline.json`. Each count may only
go down, so new code holds to every tenet from the first day, and old code gets there bit by bit. What may be wrong, and a check
cannot be sure of, stops nobody: `bunx tenets review --all` lists it.

## Packs

| Pack | What it is about |
|---|---|
| `accessibility` | WCAG 2.2: a page anyone can use, whatever they see, hear or press |
| `architecture` | The principles a codebase is split by, for people and agents (always included) |
| `claude-agent` | Agents that run on the Claude Agent SDK |
| `drizzle` | Drizzle, with migrations that never change once applied |
| `git` | Conventional Commits, and hooks that run the checks (always included). `git({ changelog: true })` also holds the project to a changelog, which `tenets new` turns on |
| `hono` | The server's HTTP API, built with Hono |
| `http-api` | An HTTP API that others build on, whatever framework it is made with |
| `library` | A package others install: what it exports, promises and ships |
| `observability` | Logs, traces and measures that say what went wrong, and for whom |
| `performance` | What a web app costs: how fast it starts, what its pages leak, and what it does at rest |
| `react` | React's own rules for components and hooks, wherever they are drawn |
| `react-native` | A React Native app for iOS and Android, built with Expo |
| `react-web` | A React app for the browser, served and built by Bun |
| `security` | What OWASP asks of a web app: secrets, input, access, and the packages it is made of (in a new project from the start) |
| `server` | A program that answers requests: how it starts, stops, and lives with what fails |
| `shadcn` | Components from shadcn/ui, which are yours to change |
| `structure` | Where each part of an app goes, and which may import which (in a new project from the start) |
| `style` | An opinion on how code reads: small, plain and written one way (in a new project from the start) |
| `tanstack-query` | Server state with TanStack Query |
| `testing` | Tests that fail when something is broken, and only then (in a new project from the start) |
| `typescript` | Strict types, sound code, tests, and nothing left behind |
| `ui-design` | What makes a screen clear: the usability heuristics, design tokens, hierarchy and narrow windows |
| `zod` | Schemas that check what comes in, and never drift from their types |

Each brings the ones it builds on, and they fit together in one repo. `bunx tenets list` shows every tenet you hold to.

## The presets beneath them

A tenet is a sentence you can remember, and one can stand for many rules. With every pack, more than 500 lint rules are on. Most
have no tenet of their own, because they come from presets that people already know:

- **Linting:** `bun lint` with its [`correctness`, `suspicious` and `perf`](https://bun.com/docs/lint#turn-on-a-group-of-rules) groups. They hold rules from ESLint, typescript-eslint, React, jsx-a11y, import, unicorn and more. The few that are off say why in the pack.
- **Formatting:** [`bun fmt`](https://bun.com/docs/format), by the settings your project has, or its own defaults.
- **Types:** TypeScript's `strict`, and four more of its checks.

`bunx tenets rules` lists every rule that is on, and the tenet or preset it comes from.

## Make them yours

What a project decides for itself is in its `tenets.config.ts`:

```ts
import { defineTenets } from '@aliofye/tenets';
import { hono, reactWeb, structure, style } from '@aliofye/tenets/packs';

export default defineTenets({
  packs: [structure(), reactWeb(), hono(), style({ functionLines: 50 })],
  folders: { routes: 'server/api' },
  rules: {
    'style/no-let': { severity: 'off', reason: 'we like let' },
    'typescript/no-explicit-any': { ignores: { 'server/old': 'gone by spring' } },
  },
});
```

- **`folders`** says where the parts of your app are, for the `structure` pack. Without that pack, nothing asks. With it, a tenet says `{routes}`, and the guides, checks and examples then all use your path. `false` says you have none. The check says which tenets it could not check, for lack of their folder.
- **`rules`** sets a tenet to `off`, `warn` or `error`, or lists the files it `ignores`, with the reason. `warn` leaves what its checks find to the review, and `error` has it stop a commit. You hear when a file no longer needs it.
- **`tools`** swaps the tool for a job, or takes it out with `false`. A project that has Vitest runs its tests with it: `tools: { test: bunTest }`, from `@aliofye/tenets/tools`, keeps them on Bun's.
- **`include`** and **`ignores`** say which files are your code, and which no tenet looks at, such as what a tool wrote.

## Write a tenet

```ts
import { defineTenets } from '@aliofye/tenets';
import { lines } from '@aliofye/tenets/checks';

export default defineTenets({
  packs: [],
  tenets: [
    {
      id: 'shop/prices-in-cents',
      says: 'A price is a whole number of cents',
      why: 'Parts of a cent get lost in sums',
      how: 'Read it with `cents`, in shared/cents.ts',
      check: lines({ pattern: /parseFloat\(.*price/i }),
      example: { 'web/price.ts': 'const total = parseFloat(price); // ✗\n' },
    },
  ],
});
```

Only `id`, `says` and `why` are needed: a tenet without a check is still taught. In an example, each line that ends in `✗` is
wrong and no other is, and `bunx tenets test` tries the check on it. When what it finds may well be fine, give the tenet
`severity: 'warn'`: it then stops nobody, and the review says where to look.

| Check | What it looks for |
|---|---|
| `imports` | What some files may import, or never, in the words of ESLint's `no-restricted-imports` |
| `sharedBy` | What is shared, and used by one side only |
| `pure` | Code that should only compute, and reads the clock, a file or chance |
| `lines` | Lines that match a pattern |
| `requires` | A project that does one thing, and lacks what goes with it: a server, and nothing that hears `SIGTERM`. That may be elsewhere, so it is for the review |
| `filenameCase`, `colocatedTests` | How files are named, and where tests are |
| `lint` | Any rule `bun lint` has |
| `slowTests` | Tests that take over a second |
| `slowTestRun` | All the tests together taking longer than the seconds you give it |
| `mutants` | Bugs put in the lines that changed, one at a time, that no test notices. Only `tenets review` runs it |
| `command` | Any command that fails when something is wrong |

**What a check can't tell** is read for. Once the work is finished, `bunx tenets review` tells the agent to have its diff reviewed,
with only the tenets that diff puts in question. A tenet narrows when with `review`: the `files` it is about, and what a line that `changes` says. One
with a check has it too when the check sees only a part.

**Tests are tried out too.** With the `testing` pack, the review breaks the lines that changed, one at a time, and names each bug
that no test noticed. [Stryker](https://stryker-mutator.io) does it, in a copy of the repo, and stops after a minute. Your
tests run against broken code then, so they must not reach anything real, such as a live database.

To let only one folder import something, disallow it everywhere and ignore that folder: `imports({ disallow: ['stripe'], ignores: ['src/payments'] })`.

A check of your own is an object with `finds`, a function that takes the project and returns what is wrong.

**A pack** is tenets that belong together, with what a project needs to follow them: where things go, a guide, how to set it up,
skills for agents. Anyone can make one with `definePack`, in a package of their own.

## What is whose

- **Your app never imports Tenets.** Take it away, and the app still builds and runs. Only `tenets.config.ts` does, and a check holds that line.
- **It changes none of your settings.** `tsconfig.json`, `knip.json`, `bunfig.toml` and the like are yours. What its checks need on top, it keeps in `node_modules`. So your editor shows only what your own `tsconfig.json` asks, and the check holds the code to strict types besides.
- **What it adds to your repo is marked as its own:** `tenets.config.ts`, a part of `AGENTS.md`, git hooks, links to its skills, and a few scripts in `package.json`. An update brings them up to date. Git hooks you have already stay in charge: Tenets then says what to run from them. A marked part that you changed is yours: it stays as it is, and the update says so.
- **Your build may see its config.** When your `tsconfig.json` takes in every file, put `tenets.config.ts` under `exclude`, or your build writes it out too.
- **You can take it out.** `bunx tenets remove` takes out all of that, and says what still names Tenets. Your lockfile may keep newer versions of packages you share, within the ranges you accept. When someone removes only the package, the hooks say that nothing was checked, and let the commit through.
- **It makes no app code.** Bun, Expo and the others do that, and a helper you copy is yours.

## What agents get

`AGENTS.md` gets a section that points at the guides of your packs. Claude Code loads them by itself, and other agents are told
to open them. A tenet marked ✓ is also a check, so an agent that misses it can't commit. For the rest, `bunx tenets review`
has its diff reviewed once the work is finished, and says about what, with the places a check found and could not be sure of. What only your project knows goes in
its own `docs/architecture.md`. Agents also get three skills, in `.agents/skills`:

| Skill | What it does |
|---|---|
| `architect` | Decides where a change belongs and what shape it takes, before any code |
| `prototype` | Shows an idea in the real app fast, and builds it properly once you say yes |
| `review` | Has the work read by an agent that didn't write it, and fixes what holds up |

## Commands

| Command | What it does |
|---|---|
| `bunx tenets check` | Checks what the project holds to. A commit checks the code and runs the tests that import what changed, and says only what stops it. A push and CI run everything |
| `bunx tenets format` | Lays out every file |
| `bunx tenets guide` | Prints how code is written here |
| `bunx tenets changelog` | Prints what the changelog says of the version this commit is tagged as, or of one you name, for the notes of its release. It fails when that is nothing |
| `bunx tenets review` | Tells the agent to review its diff, for the tenets the diff puts in question and no check can tell. Name a commit to start from that one. With the `testing` pack it also names the bugs your tests miss. `--done` writes down that it was, `--all` prints every one, with what may be wrong anywhere in the code |
| `bunx tenets rules` | Lists every lint rule that is on, and the tenet or preset it comes from |
| `bunx tenets explain <tenet>` | One tenet: why, how, and an example |
| `bunx tenets baseline` | Lets past what the project breaks today |
| `bunx tenets test` | Tries the examples of your own tenets |
| `bunx tenets setup` | Prints which tools make the app, and what to change after |
| `bunx tenets update` | Moves to the newest version, brings `tenets.config.ts` up to it, and shows what it finds in your code |
| `bunx tenets remove` | Takes Tenets out again, and leaves what is yours |

## Helpers

Small pieces that are easy to get slightly wrong. `bunx tenets copy serial src/lib` puts one in that folder with its test, and it is
your code from then on: change it as you like, and no update touches it.

| Name | What it does |
|---|---|
| `serial` | `serialQueue` and `coalescing`: work on the same thing runs one at a time |
| `background` | `inBackground`: work nobody waits on, whose failure is still logged |
| `domainError` | `DomainError`: a request turned down on purpose, with a code that knows no HTTP |
| `fill` | `fill`: puts values in a prompt or message kept in a Markdown file |
| `exactly` | `exactly`: a Zod schema that must match its type, optional fields too |

## Work on Tenets

[CONTRIBUTING.md](CONTRIBUTING.md) says how it is built, and how to add a tenet, a pack or a tool. MIT licensed.
