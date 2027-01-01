# Changelog

What each version changes for a project that uses Tenets, and what to do about it. Earlier versions are in the
[commits](https://github.com/aliofye/tenets/commits/main).

## 0.12.0

`bunx tenets update` now does what a new version asks of your settings. Run it, look at the diff, and fix what the check finds.

### Added

- An update takes out of `tenets.config.ts` the packs, rules and options that are gone, with what was imported only for them, and gives the rules about a renamed tenet its new name, there and in `tenets.baseline.json`. In a project from before 0.11.0 it adds the pack `structure`, so the layout is held as before. Take `structure()` out if you don't want that: it stays out. A script that only calls a command that is gone goes too. None of your code changes. The new version does this, so it works from 0.6.0 on, and after moving the version by hand.

### Fixed

- `tenets add` no longer breaks an import of packs with a comment after the last, and finds a list of packs that has a name of its own.

## 0.11.1

Run `bunx tenets update`. There is nothing else to do when you come from 0.11.0.

### Fixed

- `drizzle/immutable-migrations` no longer reports a `snapshot.json` that changed or is gone. No database runs one: drizzle-kit only compares the schema with the newest. A `migration.sql` that changed or is gone is still reported.

## 0.11.0

Tenets works in any codebase, and no longer asks where you keep things. Run `bunx tenets update`, then `bun check`. To go on holding
your project to the layout of Tenets (`server/`, `web/`, and what may import what), add `structure()` to `packs` in `tenets.config.ts`.
It may find new things: rules that were silent because your server is not in `server/` now run.

### Changed

- **Breaking:** the tenets about folders hold only in a project that has the new pack `structure`. `tenets new` adds it, and `tenets add` does not. When your config names `folders` and lacks the pack, the check says so. A name such as `{server}` in `ignores`, `include` or a tenet of your own needs the pack too, or a line under `folders`.
- **Breaking:** every other tenet knows code by what it says, whatever its folder. The code of a server is what answers requests, and all that imports, with Bun, Node, Deno, Hono, Express, Fastify, Koa, Elysia, Nest, Next.js or Cloudflare. When it finds no such code, the check names the tenets that looked at nothing. Logging, settings, time limits, uploads, rate limits, API descriptions, error formats, graceful shutdown and health checks are now looked at everywhere.
- **Breaking:** `architecture/shared-code-imports-no-app` is now `structure/shared-code-imports-no-app`. The checks of `architecture/functional-core-imperative-shell` and `architecture/colocation` are now `structure/functional-core` and `structure/shared-code-is-shared`, and the two are read for in review.
- With `structure`, a tenet about a folder the project does not have is no longer counted as kept. The check says how many were not checked, and for which folders. `folders: { server: 'src' }` says where that code is, and `server: false` that there is none.
- **Breaking:** `tenets copy` asks for the folder, as in `bunx tenets copy serial src/lib`, unless the project has `structure`. `tenets setup` says that its paths are only the layout Tenets starts with.
- A review asks about a changed line that puts a tenet in question, also when its file is not in the folder the tenet names.

### Added

- For tenets of your own: `files` of a check also takes a function that finds them, such as `serverFiles`, `apiFiles` and `importing('react-native')` from `@aliofye/tenets/checks`. `withPack` on a tenet has it hold only beside another pack.

### Removed

- **Breaking:** the pack `electrobun`, and the helpers `tied`, `terminalEnv` and `webkitFix`: they were what one team learned of one framework. Take the pack out of your config. A helper you copied is yours, and stays.
- **Breaking:** `claude-agent/session-modules`, `claude-agent/agent-agnostic-tools` and `claude-agent/prompts-in-files`, which were an opinion, with the check `maxTextLength`. Take them out of `rules`.
- **Breaking:** the folders `desktop`, `prompts`, `sessions`, `agentTools` and `claude`. When a tenet of your own names one, say where it is under `folders`.

### Fixed

- `tenets add` adds its checks to the hooks of a project that has Husky, whose commits went unchecked. In one you have already, run `bunx tenets add git`.
- After a baseline, a tenet that asks for something the project lacks no longer finds its own name in `tenets.baseline.json` and takes it for that.

## 0.10.0

Tenets checks commits, and stays out of the way in between. Run `bunx tenets update`, then `bun check`, and fix what it finds: the
hooks you have stay as they are. When your tests take over 10 seconds together, the check now fails. Make them faster, or set
`testing({ maxSeconds: 20 })`.

### Changed

- **Breaking:** a commit also runs the tests, but only the ones that import what changed. A test that reads another file some other way runs at the push. `tenets check --quick` does so too. A push and CI still run everything.
- **Breaking:** `testing/fast-test-run` fails the check when the tests a commit or a push runs take over 10 seconds together, and names the slowest files. `testing({ maxSeconds: 20 })` sets another limit. CI does not judge it, since its computers are slower. The check `slowTestRun` is there for tenets of your own. A test tool of your own takes part when it names the rules `SLOW_TEST` and `SLOW_TEST_RUN` in what it finds.
- **Breaking:** a project that has `vitest` among its packages runs its tests with it, by its own settings: all of them, those of a change at a commit, and in a review. When they are written for `bun test`, set `tools: { test: bunTest }`, with `bunTest` from `@aliofye/tenets/tools`.
- **Breaking:** `tenets perf` is gone, with `perf` in `tenets.config.ts`: it needed settings written by hand for one app, and Tenets is for any code. Take `perf` out of your config. `performance/performance-budget` now asks for a budget held by size-limit or Lighthouse CI, and `bunx tenets setup performance` says how.
- The tests run only once every quick check holds, so a mistake the linter sees is told in under a second.
- `AGENTS.md` no longer asks for `bun run check` before an agent is done: the commit does that. The review is asked for once, when the whole work is finished.
- `tenets check` no longer prints the whole text for the review, only that there is one to do.
- A reviewer reads the diff and what it calls, or what calls it, and runs no checks.
- **Breaking:** for a tool of your own, `incremental` says that it can look at only what a change affects, as `onlyAffected` of the project asks. Without it, a commit leaves that tool for the push, and says so.
- `tenets update` shows what the new version finds, and where to read what changed.
- `tenets link` lays out a settings file of yours that it changed, and no other.

### Added

- A tool of your own can be picked by what a project uses, with `detects`.
- `testing/mutation-testing`: `tenets review` puts small bugs in the lines that changed, one at a time, and names each one that no test noticed. It runs the tests that import what changed, in a copy of the repo, stops after a minute, and says when it saw only a part. It never runs at a commit or a push. The check `mutants` is there for tenets of your own. A test tool of your own takes part when it has `affectedSince`.
- The pack `ui-design`: answering every press, undo or a question before what cannot be taken back, errors that help, design tokens, visual hierarchy and narrow windows.
- `tenets review <commit>` starts from that commit, for work that is on the main branch already.
- `testing/fast-tests` warns of each test that takes over a second, and the check `slowTests` is there for tenets of your own.

### Fixed

- A hook from an older version is safe to keep, though a commit now runs tests: Tenets forgets which repo git says it is in, so a test that makes a repo of its own never adds to your commit.
- Tenets no longer passes what is in your `.env` files on to what it runs, so your tests see what they see when you run them yourself. `bun test` still reads `.env` of its own accord.
- A project without the types of Bun can type check its `tenets.config.ts`.
- `tenets baseline` no longer leaves a file that the formatter stops at, in a project whose layout is not Tenets' own.
- A project that has Knip 5 of its own gets what it finds, and not its report as it is.
- `library/trusted-publishing` lets an empty token pass, and `ui-design/user-control-and-freedom` the stories of Storybook.
- A project whose package manager is not on the computer is told so.
- `typescript/no-unused-code` follows a page to its scripts, as Bun does, so a React app that a server imports as HTML is no longer called unused. What shadcn wrote uses its packages. In a project you have already, add `"**/*.html"` to `entry` in `knip.jsonc`. Settings without a list of entries get Knip's own, so none of them is lost.

## 0.9.0

An update may turn a green check red. `bunx tenets baseline` lets past what is there today.

### Added

- `typescript/no-param-mutation`: a function never changes a value it was given, with an assignment or with `push`, `sort` or `set`.
- `server/ports-and-adapters`: only the store, the integrations and HTTP reach files, the network or a database. The server's `main`, `config` and `env`, and scripts, may too.
- `server/injected-clock`: a service is given the time and chance, as in `(order, now = Date.now())`.
- `server/stateless-processes`: no module of the server keeps state, apart from the store and the integrations.
- `react-web/gateway` and `react-native/gateway`: only the app's `api` folder calls the server.
- `react-web/shared-state-in-stores` and `react-native/shared-state-in-stores`: what outlives a component is in a store. The folders `webStores` and `mobileStores` say where.
- `react/no-contradictory-state`: one `status`, not `isSending` beside `isSent`.
- `lint(rules, { ignores })`: folders a lint rule doesn't hold for.

### Fixed

- Two tenets that hold different files to one lint rule each report what is in theirs, and nothing else.

## 0.8.0

An update may turn a green check red. `bunx tenets baseline` lets past what is there today.

### Removed

- **Breaking:** `tenets guide --unchecked`. Use `tenets review --all`, which also prints the tenets a check sees only a part of.

### Added

- `tenets review`, which `tenets check` also ends with: it tells the agent to have its diff reviewed, with only the tenets that diff puts in question and no check can tell. `tenets review --done` writes down that it was, so a file is asked about again only when it changes.
- Checks for 41 tenets that were only taught. Where a check sees a part of a tenet, the rest is read for in review, and the guides say `✓ (in part)`.
- The check `requires`: a project that does one thing, and lacks what goes with it.
- `review` on a tenet: the files and the changed lines that put it in question.
- `tanstack-query/error-handling`: a query that failed never reads as an empty one.

### Changed

- `bun test` runs with `--randomize`, so tests that need each other fail. A failure prints the `--seed` that brings its order back.

## 0.7.0

### Added

- `tenets rules` lists every lint rule that is on, and the tenet or preset it comes from.

### Changed

- **Breaking:** format settings live in `bunfig.toml`, not in files of oxfmt.
