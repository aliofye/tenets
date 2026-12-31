# AGENTS.md

Guidance for anyone working in this repo, people and agents alike. `README.md` says what Tenets is, and `CONTRIBUTING.md` how it is built and how to add to it: read both first.

- `bun run check` checks what Tenets holds to, and `bun run format` lays out the files.
- A tenet that is new or stricter reaches every project that updates, so say in the commit what it finds and why.
- Never loosen a tenet so that a project passes: the project is what changes.
- This repo is public: nothing private to a project goes in it.

<!-- tenets: `tenets add` writes this part -->
## How code is written here

**Read these guides before you plan or write code** (`bun install` makes them, and `bun run guide` prints them). They say where code goes and what it holds to, and checks hold you to each tenet marked ✓. The rest, and those marked ✓ (in part), are read for in review:

- architecture: @node_modules/.tenets/guide/architecture.md
- git: @node_modules/.tenets/guide/git.md
- typescript: @node_modules/.tenets/guide/typescript.md
- style: @node_modules/.tenets/guide/style.md
- library: @node_modules/.tenets/guide/library.md
- security: @node_modules/.tenets/guide/security.md
- testing: @node_modules/.tenets/guide/testing.md
- project: @node_modules/.tenets/guide/project.md

`docs/architecture.md`, if there is one, says what this project decided for itself: read it too.

**Skills for work that comes back** are in `.agents/skills`, each with when to use it: how to design a change, prototype one, and have one reviewed.

**To start an app, or take on a new part of the stack,** run `bunx tenets setup` and follow what it prints: it names the tool that makes the files, and what to change after.

**Before you say you are done,** run `bun run format` and `bun run check`. When a check fails, fix the code (`bunx tenets explain <tenet>` shows an example): change a tenet only when the person asks, or the tenet is wrong, and say so.

**When the check ends in `REVIEW YOUR CHANGE`,** do that review then, as it says, before you say you are done. It lists the tenets no check can tell whether your diff keeps, so a green check alone is not enough.
<!-- /tenets -->
