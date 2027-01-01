---
name: review
description: Have finished work reviewed by an agent that did not write it, confirm what it finds, and fix what is real. Use before shipping a change, or when someone asks for a review of the work so far. Not for a change so small that reading it again would find nothing.
---

# Review

Whoever wrote the code reads what they meant. So someone else reads what it says.

## 1. Commit first

The commit runs the checks. If you are not to commit, run `bunx tenets check --quick`. A reviewer should not spend time on what a check finds.

## 2. Send a fresh reviewer

Start a new agent that may only read. It reads the diff, and beyond it only what the change calls or what calls it: never the whole app, and it runs no checks or whole test suites. Give it the diff against the default branch, what was asked for, and where the project's rules are (`AGENTS.md`, `docs/architecture.md`, `bun run guide`). Don't tell it how the work went, or what you think of it. If you can't start one, begin a new session for it, or say that the review was your own.

Ask it for these, each with its file, line and an input or a state that makes it go wrong:

- what does something other than what was asked, or misses a case;
- what fails without anyone hearing of it, or breaks when two happen at once;
- a test that was weakened, or would pass without the change;
- a secret, or input from outside that is trusted;
- a tenet that is broken where no check looks. `bunx tenets review` prints the ones this change puts in question, each with its id and files: have it go through them one by one, and answer each.

No style remarks: the checks have those.

## 3. Confirm, then fix

A finding is a claim. Read the code, or make it happen, before you change anything, and drop what doesn't hold up. Fix the cause of each real one, with a test that fails without the fix, and commit. Then `bunx tenets review --done`, so nobody is asked about the same code twice.

## 4. Say what came of it

Each finding in a line: what it was, whether it was real, and what you did. Say so plainly when there was nothing.
