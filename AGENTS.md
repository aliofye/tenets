# AGENTS.md

Guidance for anyone working in this repo, people and agents alike. `PRINCIPLES.md` says what
Tenets is for and what wins when two aims conflict, `README.md` what it is, and `CONTRIBUTING.md` how it is built and how to add to
it: read all three first.

- `bun check` checks what Tenets holds to, and `bun run format` lays out the files.
- A tenet that is new or stricter reaches every project that updates, so say in the commit what it finds and why.
- **No backwards compatibility.** Tenets is pre-alpha. Every change is made the way it should be, and breaks what it has to: no shims, no aliases, no deprecation periods, no code for old versions or old formats, and no default that protects someone who might still rely on the old one. `tenets update` takes a project to the newest version, breaking changes included, and migrates it. What you rename or take out goes in `setup/migrations.ts`, for the version that does it, and entries for versions nobody is on are deleted.
- Never loosen a tenet so that a project passes: the project is what changes.
- This repo is public: nothing private to a project goes in it.

<!-- tenets 2cf65195: this part is from Tenets, and an update brings it up to date -->
## How code is written here

**Read these guides before you plan or write code** (an install makes them, and `bunx tenets guide` prints them). They say where code goes and what it holds to, and checks hold you to each tenet marked ✓. The rest, and those marked ✓ (in part), are read for in review:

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

**Tenets checks a commit, and stays out of the way until then.** Write the code, try it with the test you are working on, and commit: no need to run `bunx tenets check` yourself. The commit checks the code, and runs the tests that import what changed. Run `bunx tenets format` before it. When it stops you, fix the code (`bunx tenets explain <tenet>` shows an example): change a tenet only when the person asks, or the tenet is wrong, and say so.

**When the whole work is finished,** and not at each commit, run `bunx tenets review` once and do what it says, before you push. It lists the tenets that no check can tell whether your diff keeps.

**If you are not to commit,** run `bunx tenets check --quick` once at the end instead: it is what a commit runs.
<!-- /tenets -->
