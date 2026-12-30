---
name: architect
description: Decide where a change belongs and what shape it takes, before any code is written. Use for a new feature, a change that touches several folders, a new dependency, table or outside service, or when someone asks how something should be structured. Not for a fix in one place.
---

# Architect

The answer is a short design the person can say yes or no to. Write no code of the app's until they do.

## 1. Read before deciding

- Read `docs/architecture.md` and `tenets.config.ts`: what this project decided, and why.
- Read the code the change touches and everything that calls it. Find the nearest thing the project already does and follow it, unless you can say what is wrong with it.
- Search for what exists: a type, a helper, a component. Say what you will reuse.

## 2. Decide

Answer each in a sentence. One you can't answer is a question to look into, and only then to ask.

- **What changes together?** That sits together. If the change lands in many folders, the boundary may be wrong: say so.
- **Who owns each fact?** One place decides it, and the others are told.
- **What crosses the edge?** Each outside system stays behind the one folder that knows it.
- **What goes wrong halfway?** For each step that can fail: who finds out, and what is left behind. For each read, wait and write: what if two run at once.
- **What is hard to undo?** Stored data, a public API, a dependency. Spend your care there, and pick the simplest thing for the rest.

If the structure has to change first, make that a step of its own that changes nothing a person sees.

## 3. Propose

Give one recommendation, in less than a page: what changes for the person using it, where the code goes, the steps in the order you would commit them, how each is checked, and what you leave out. Name another way only when it is a close call, with what would tip it.

## 4. Write it down

Once they agree and it is built, add to `docs/architecture.md` what the next person would wonder about, and why, in the same commit. When a rule can hold it, add the rule to `tenets.config.ts` instead: a check is remembered, and a sentence is not.
