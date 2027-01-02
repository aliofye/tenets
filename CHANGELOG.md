# Changelog

What each version changes for a project that uses Tenets, and what to do about it. Earlier versions are in the
[commits](https://github.com/aliofye/tenets/commits/main).

## Unreleased

Tenets is a lot stricter, mostly with ready-made lint rules, so an update will find much in code that passed. Run
`bun lint --fix -c node_modules/.tenets/lint.json` first, which puts right what it can: braces, `interface`, the order of imports and more.
`bunx tenets baseline <tenet>` lets what is left past, so that only new code is held to it.

### Changed

- **Breaking:** `library/changelog` is gone. Its place is `git/changelog`, which is off until a project turns it on, whatever packs it has: see below.
- **Breaking:** no comment turns a check off any more. `typescript/no-suppression-comments`, which was `typescript/ban-ts-comment`, stops every `eslint-disable`, `@ts-expect-error`, `@ts-ignore` and the like, with a reason or without, in tests too. Fix the code. When a tenet is wrong for a file, name that file under `rules` in `tenets.config.ts` with the reason, so every exception is in one place.
- **Breaking:** `// Dropped: <reason>` is gone, and `architecture/no-swallowed-errors` finds every error that is caught and forgotten, also in the second half of a `.then`. The update takes those comments out of your code, and the check then shows what was under them. Ask for the one error you expect, by its code or its type, and throw the rest.
- **Breaking:** an update now starts from 0.15.1. Settings, hooks and parts of files that an older version wrote are no longer recognised: update to 0.15.1 first.
- **Breaking:** the shape of an object is an `interface`, where it was a `type`. `bun lint --fix` rewrites them. TypeScript takes an `interface` for no `Record<string, …>`, as it may get more fields elsewhere: where that stops the build, pass `{ ...query }`.
- **Breaking:** file names are checked by the linter's own rule, which takes an abbreviation for a word: `SvgIcon.tsx` and `parseUrl.ts`, not `SVGIcon.tsx` and `parseURL.ts`.
- **Breaking:** functions are checked by `func-style`. One that reads `this` or is a generator is now `const name = function …` too. Only one with overloads stays a declaration.
- **Breaking:** the rules `tenets/arrow-functions` and `tenets/type-over-interface` are gone. Take out comments that turn them off.
- `typescript/no-floating-promises` finds `void save()` everywhere, a function that gives a promise and is not `async`, a value handed back where none is wanted, a promise chain in another, and `return save()` in a `try`, whose `catch` never hears that it failed.
- `typescript/no-type-coercion` finds `if (name)` where `name` is a text or a number that may be missing: an empty text and zero count as no there. Say which you mean, as in `name !== undefined`.
- `typescript/no-explicit-any` finds an error in `.catch` that is not `unknown`, and `string | void`.
- `style/consistent-syntax` has one way for a cast (`as`), a `Record`, a generic constructor, `+=`, `order.name`, a copied `Date`, a class that is switched on and off, and more, and no assignment in a `return`.
- `style/no-default-export` wants imports first, with an empty line after them, types in an `import type` of their own, and `import path from 'node:path'` as `import { join } from 'node:path'`.
- `style/jsx-shorthand` wants `<>` for a fragment, and `’` in place of a bare `'` in text.
- `accessibility/name-role-value` finds a link that says "click here" or "learn more".

### Added

- `style/curly`: what an `if` or a loop runs is in braces.
- `style/no-inline-comments`: a comment is above its line, and none is a TODO.
- `style/explicit-over-implicit`: what the code does is written in it, as in `parts.join(',')`, `Number.parseInt(text, 10)` and `const answer = await ask()` before `answer.status`.
- `style/consistent-classes`: one class to a file, and no method that needs no `this`.
- `style/readable-regex`: groups have names, as in `(?<year>\d+)`.
- `style/prefer-built-ins`: `list.at(-1)`, `replaceAll`, `Number.parseInt`, `Math.min`, `{ ...order }`, `[...list]`, `import.meta.dirname` and the like, where they were written out by hand. What needs newer JavaScript than your `tsconfig.json` has is not asked for.
- `typescript/no-empty`: no empty block or function without a word why.
- `typescript/no-non-null-assertion`: no `!` to say that a value is there, outside tests. Ask whether it is, or `throw` when it is not.
- `typescript/possible-problems`: code that runs and cannot mean what it says, such as `a === a`, `new Boolean(false)`, a loop that goes round once and a `for … in` that reads what is inherited.
- `react/button-has-type`, `react/no-legacy-apis` and `react/display-name`.
- `tenets changelog [version]` prints one version's section, to use as the notes of its release, and fails when there is none.
- `git/changelog` holds a project to a changelog: put `git({ changelog: true })` under `packs` in `tenets.config.ts`. It then needs a `CHANGELOG.md`, and a section for each version that is released, by a tag such as `v1.2.3` or in the `package.json` of a package people install. A tag without one is stopped on a push from the commit it is on, and in CI. The guide says how to write it. `tenets new` turns it on and starts the file. An existing project hears nothing until it turns it on.
- `tenets --version` and `-v`.

### Fixed

- `typescript/recommended-rules` reports casts to a narrower type, such as `x as unknown as Order`, methods taken off their object, functions that could be outside another (not in a component's file), and generators without a `yield`. They were on, and what they found was lost.
- A commit is held to what is in it. A file staged with a mistake and put right only on disk went in with the mistake, and a file you never added could stop a commit. Where the two differ, a copy of what is staged is checked.
- A command that is not there fails. `tenets chekc` printed the help and passed, so a typo in CI checked nothing.
- `tenets add` points a `CLAUDE.md` you have already at `AGENTS.md`, in a marked part that `tenets remove` takes out. It used to skip it without a word. `tenets update` does the same once, for a project that has Tenets already.
- A commit runs the quick checks of a tenet that has slow ones too. It used to leave out the whole tenet until the push.
- `style/max-lines-per-function` counts right where there are emoji.
- A lint rule for some folders holds only in those: one for `server/http/routes` also found `examples/server/http/routes`.

## 0.15.1

### Fixed

- `--help` and `-h` after any command say what there is and do nothing. `tenets update --help` updated, and `tenets remove --help` took Tenets out.
- A command refuses an option it does not know, such as `tenets update --dry-run`, before it does anything. It used to go ahead as if nothing had been asked.

## 0.15.0

Every pack was read against the documents it names. Where it asked for the wrong thing, or stopped what those documents recommend, it is put right. Run `bunx tenets update`.

### Changed

- **Breaking:** `claude-agent/enforce-with-permissions` no longer takes `canUseTool` for a limit. Under `bypassPermissions` the SDK approves a tool without asking it, so an agent held back by that alone could do nearly anything. Use `disallowedTools` or a `PreToolUse` hook, which hold in every mode. It sees `setPermissionMode('bypassPermissions')` too.
- **Breaking:** `tanstack-query/custom-hooks` is gone, and `tanstack-query/query-options` is there. Calling `useQuery` in a component is fine, as the author it named says. What matters is that a key and its function are together, in `queryOptions`. The update takes the old name out of your config. Hooks you have can stay.
- `style/consistent-syntax` has a rule of its own for `type` over `interface`, `tenets/type-over-interface`. A comment that turns off `typescript/consistent-type-definitions` can go, and the check says so.
- For the review, and no longer stopping a commit: `drizzle-kit push` in a script, and `refetchIntervalInBackground`.
- Better advice: how a Claude session can fail with a `success`, the status of Hono's `HTTPException`, custom migrations in Drizzle, `SameSite` and forged requests, and the id of a session in a log.
- The setup of `shadcn` no longer runs `init`, which stops to ask. That of `testing` uses Bun's own `environment = "happy-dom"`. That of `performance` counts only what a first visit loads.

### Fixed

These no longer stop what is right:

- `accessibility`: `role="status"` and other roles the linter wanted an element for, a `<section>` that scrolls, `aria-invalid={false}`, and `aria-invalid` on a component.
- `architecture`: a `catch` that returns the error itself, and JSON cast to an object of `unknown` values.
- `claude-agent`: a `break` that leaves a `switch` or an inner loop, or a loop that reads no session. One with a label that leaves the session is found.
- `drizzle`: the move `drizzle-kit up` makes to a folder for each migration.
- `git`: the type `revert`, a subject with `Reapply`, scopes such as `API`, `@acme/ui` and `web, server`, and a subject that ends in "etc.".
- `hono`: a route that imports Valibot, ArkType or a `hono-` package.
- `library`: a token given to a step that only installs.
- `observability`: `nextPageToken` and the like.
- `react`: `size`, `maxDuration`, `unstable_settings`, `Route` and other exports a framework reads from a page, and `done` beside `loading`. In `react-web` and `react-native`, a call to the server in the `api` folder of a feature.
- `security`: `MAX_TOKENS=4096` and other limits in `.env`, JSON for a `<script>` with every `<` escaped, `raw` of a logger, and a column from a list in the code.
- `shadcn`: `Slot` from `radix-ui`, `use-render` and `merge-props` of Base UI, and the folder in `#components/ui`.
- `structure`: a shared module that two parts use by way of another.
- `style`: pages named for Next.js, Expo Router, TanStack Router or React Router, tests in `e2e/`, `orders.integration.test.ts`, `hooks.test.tsx` for `hooks.ts`, an `interface` that adds to what another package declares, functions with overloads or an `asserts` type, and JSX without the `react` pack. `--fix` no longer breaks a function with a `this` of its own, `new.target`, or a place that needs brackets.
- `tanstack-query`: what a router loads, and queries in a project whose client has them all throw, by `defaultOptions`. An inline `throwOnError: false` no longer counts as handling the error.
- `ui-design`: a see-through `bg-black/50`.

## 0.14.0

A check now stops a commit only for what it is sure of, and a commit that passes says one line. [PRINCIPLES.md](PRINCIPLES.md)
says what Tenets is for, and what wins when two aims conflict.

### Changed

- **Breaking:** what a check cannot be sure of no longer shows in `bunx tenets check`. `bunx tenets review` names it, with the place, when it is in your change, and `bunx tenets review --all` wherever it is. That goes for every tenet that only warned, and for what you set to `warn` under `rules`. A commit message is the exception: what is doubted of it is said as you commit, and lets it through.
- **Breaking:** `tenets new` starts a project with `style`, `testing` and `security` too, besides `structure`. Take out of `tenets.config.ts` what you don't want. `tenets add` only says that they are there.
- **Breaking:** these stopped a commit, and are for the review now, since the code alone cannot tell: `accessibility/focus-visible`, `accessibility/reduced-motion`, `hono/chained-routes`, `hono/problem-details`, `http-api/openapi`, `http-api/safe-methods`, `observability/context-propagation`, `observability/health-checks`, `performance/code-splitting`, `security/password-storage`, `security/security-headers`, `server/graceful-shutdown`, `testing/fast-test-run`, and the size limit in `security/file-upload`. To have one stop a commit as before, set it under `rules`: `'server/graceful-shutdown': { severity: 'error' }`.
- `tenets check` no longer lists the packs that hold, and `--quick` says only what stops the commit. The reminder to have the work reviewed comes with a full check.
- For whoever writes a check: `severity: 'warn'` can be set on one check of a tenet, and `requires` has it by itself.

### Fixed

- What a package gives out is no longer called unused when `exports` points at files that are not built yet, and `src/` has what they are built from.
- Chai's `expect(x).to.equal(y)` in Vitest is no longer called unfinished.
- In a project with a `tsconfig.json`, a condition in a file that none of them takes in is no longer called needless.
- `architecture/no-swallowed-errors` no longer takes code in a text of one line, or in a comment with a line of its own, for the real thing. An `ignores` you have for that can go, and the check says so.
- `style/filename-case` leaves `.d.ts` files alone, whose names tools choose.

## 0.13.0

Tenets no longer changes the settings of your tools, and can be taken out without a trace. Run `bunx tenets update`, look at the
diff, and commit it.

### Added

- `bunx tenets remove` takes Tenets out: its config and baseline, its part of `AGENTS.md`, its hooks, skills and scripts, and the package. A part you changed stays, and it names that and whatever else still mentions Tenets. It stops first when `tenets.config.ts` or `tenets.baseline.json` is not committed, or when a script of an install calls Tenets among other things.
- An update brings the hooks up to date too, and no longer only the guides and skills. Each part Tenets writes in a file is marked, and one that you changed stays as it is.

### Changed

- **Breaking:** `tenets add` and `tenets update` no longer write to `tsconfig.json`, `knip.json`, `bunfig.toml` or `.gitignore`, and add no packages but Tenets. The checks build on your settings, and hold the code to strict types whatever your `tsconfig.json` says. What an earlier version wrote there stays, since nothing says what was there before: it is yours to keep or take out.
- **Breaking:** `typescript/strict` now says where the code is not right by strict settings, in place of which settings are off. In a project that had them off it can find new things. `bunx tenets baseline` lets those past.
- **Breaking:** for whoever writes a tool: `configure` may not change files of the project and answers nothing, `begin` gives a new project its first settings, and `settings` is gone.
- `performance/performance-budget` is read for in review, and no check looks for a budget any more: it could not tell one from another. The update takes its `ignores` out of your config.
- `tenets add` leaves git hooks you have already in charge, wherever they are, and says what to run from them. Before, it pointed git at its own, and yours no longer ran.
- Types are checked in each part of a project that has no `tsconfig.json` at the top. A `@ts-expect-error` for what only strict settings find is allowed.
- `prepare` is now `tenets link || true`, so an install goes on without Tenets. The update changes it.
- Once only the package is removed, a hook says that nothing was checked and lets the commit through.
- A check of types no longer leaves `.tsbuildinfo` files behind.
- Tenets brings declaration files. Your own `tsc` no longer checks the code of Tenets by your settings, and you no longer get `@types/node` from it: add that yourself if your code uses Node's types and only Tenets brought them.
- Packages in `node_modules` are never checked, also where a project forgot to ignore that folder.
- `package.json` keeps its layout when Tenets adds something to it.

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
