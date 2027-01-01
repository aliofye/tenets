# Changelog

What each version changes for a project that uses Tenets, and what to do about it. Earlier versions are in the
[commits](https://github.com/aliofye/tenets/commits/main).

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
- `tenets link` lays the files out when it changed one of your settings, so the check has nothing to say of it.

### Added

- `testing/mutation-testing`: `tenets review` puts small bugs in the lines that changed, one at a time, and names each one that no test noticed. It runs the tests that import what changed, in a copy of the repo, stops after a minute, and says when it saw only a part. It never runs at a commit or a push. The check `mutants` is there for tenets of your own. A test tool of your own takes part when it has `affectedSince`.
- The pack `ui-design`: answering every press, undo or a question before what cannot be taken back, errors that help, design tokens, visual hierarchy and narrow windows.
- `tenets review <commit>` starts from that commit, for work that is on the main branch already.
- `testing/fast-tests` warns of each test that takes over a second, and the check `slowTests` is there for tenets of your own.
- **Breaking:** `testing/fast-test-run` fails the check when the tests a commit or a push runs take over 10 seconds together, and names the slowest files. `testing({ maxSeconds: 20 })` sets another limit. CI does not judge it, since its computers are slower. The check `slowTestRun` is there for tenets of your own. A test tool of your own takes part when it names the rules `SLOW_TEST` and `SLOW_TEST_RUN` in what it finds.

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
