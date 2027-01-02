# Principles

**Mission:** Tenets is for people who build with AI agents. It keeps the code easy to change, so the tenth feature is as easy to
add as the first, without them having to read every line.

Every change to Tenets is held to these. When two of them conflict, the one higher up wins.

1. **Your project stays yours.** Tenets works on any codebase, adds as little as possible, and can be updated or removed completely and safely.
2. **Easy to change comes first.** Every tenet makes the next change cheaper or stops a real mistake. The simplest code that does the job wins, and the number of lines is never the score.
3. **A block is certain.** A check stops a commit only for what it is sure of. What may be fine goes to the review, with the place to look at.
4. **Teach, check, review.** Guides come before the code, checks run at the commit, and a reviewer gets what no check can tell. A new project starts with all three.
5. **Fast commits, deep pushes.** A commit takes seconds. Slower checks run on a push, in CI or in the review.
6. **Quiet by default.** Whoever writes the code deals with the checks. The person hears only of decisions that are theirs.
7. **Never depend on an agent.** Tenets does its own critical work. It may prompt an agent, and works the same without one.
8. **Strong defaults, easy to drop.** Each tenet names its source or says that it is an opinion. Opinions that help are on in a new project, and a project can turn them off.
9. **The person decides about old code.** Tenets shows every problem in code that was there before it, and they choose what to fix now and what to record for later.
10. **Fix the code, not the tenet.** A tenet changes only when it is wrong, never to let a project pass.
11. **No backwards compatibility.** Tenets is pre-alpha: what is wrong is changed at once, without shims, aliases or support for old versions. `tenets update` takes a project to the newest version, breaking changes included, and migrates it.
