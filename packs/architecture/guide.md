# Architecture

Good structure makes the next change cheap: one reason to change touches one place, and whoever makes the change can
tell which place without reading the rest. Each tenet below serves that. When two seem to pull apart, choose what keeps
the next change smaller, and write the choice down. ✓ marks what a check enforces; the rest is yours to keep.

**To change what is there:**

1. **Find the owner.** Read the code and what calls it, and say in a sentence where this change belongs. If the honest answer is two places, a fact has two owners: fix that first.
2. **Fix the cause,** where it starts, not each place it shows.
3. **Make the change easy, then make the easy change,** as two commits. The first alters nothing a person can see.
4. **Test what it does,** through what the module exports, so the test survives the next rewrite.
5. **Write down why,** in `docs/architecture.md`, when the next person would wonder: what was decided, what was turned down, and what would make you decide again.

A check that stops you is usually right about the design: look for the missing piece before asking for an exception. A
real exception goes under `except` in `tenets.config.ts` with its reason, and is reported once it isn't needed.
