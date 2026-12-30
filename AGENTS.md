# AGENTS.md

Guidance for anyone working in this repo, people and agents alike. `README.md` says what Tenets is and how to add to the stack.

- Run `bun run guide` before writing code: Tenets keeps its own rules. `bun run check` checks them, and `bun run format` fixes the formatting.
- `core/` knows no part of the stack. What is true of one belongs in its folder in `stack/`.
- Keep nothing here that a tool can make: a part's `setup.md` names the tool, and says what to change after. Follow it by hand, or have an agent do it, when you change it.
- Files in `files/` end in `.txt`, so no tool takes them for this repo's own. `core/plant.test.ts` plants and checks them for real.
- A new or stricter rule reaches every project that updates, so say in the commit what it finds and why.
- This repo is public: nothing private to a project goes in it.
