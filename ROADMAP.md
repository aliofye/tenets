# Roadmap

What stands between Tenets and 1.0. A tenet comes in when a recognised source says it and someone has read that source.

## Done

- **The common standards have a pack:** OWASP (`security`), WCAG 2.2 (`accessibility`), OpenTelemetry and Google's SRE books (`observability`), Google's API guides and the HTTP standards (`http-api`), Semantic Versioning and the Node, TypeScript and npm docs (`library`), Testing Library, Playwright and Google's book (`testing`). `server` has the Twelve-Factor App on settings and stopping, and Amazon on timeouts and retries.
- **Tried on code nobody here wrote:** ky, ofetch, the Epic Stack, Bulletproof React and a Hono starter. What it said wrongly was put right.
- **What no check can see has a reader:** `bunx tenets check` ends by telling the agent to review its diff, with only the tenets that diff puts in question.

## Before 1.0

- **On npm.** It is installed from GitHub today. `0.x` goes there first, published from CI with trusted publishing.
- **A config that stays.** These won't change without a new major: the fields of `tenets.config.ts`, the ids of tenets, the commands, and the types a pack of your own uses. For that, one release has to go by in which none of them had to.
- **More projects that use it every day.** One does. Trying it on a repo shows false alarms, and only living with it shows whether the advice is any good.
- **A tenet that is new or stricter is a minor version,** and the release says what it finds. An update may then turn a green check red, as with a linter, and `bunx tenets baseline` lets the old breaks past. This has to be settled, and said in the README.

## After

Next.js, TanStack Router and Prisma, each from its own docs.

## What it still gets wrong

- Tests that write Chai's `expect(x).to.equal(y)` in Vitest are told that the assertion is not finished.
- Tests outside `include` in `tsconfig.json` are read without their types, so some conditions in them are called needless.
- A package whose `exports` point at built files has its public exports called unused until the entry is named for Knip.
- Whether a review was really done is the agent's word: `tenets review --done` only writes down that it says so.
- `accessibility/contrast` reads the pairs a theme names (`--card` and `--card-foreground`). Colours put together in the markup it lets by.
- `testing/no-sleep` can't tell a test that waits from a pretend server that is slow on purpose, so it only warns.
- `server/timeouts` sees `fetch` with its options written in the call. Options made elsewhere, and other clients, it lets by.
- `testing/no-focused-tests` and the two beside it know Vitest and Bun. Playwright has `forbidOnly` for the first.
- `security/no-injection` sees SQL put together inside the call. Put together a line earlier, it goes by.
