---
name: prototype
description: Build a quick prototype in the real app so the person can look at it and give feedback, then finish it properly once they approve. Use when someone calls /prototype, asks for a prototype, or asks to see how something would look or feel before deciding.
---

# Prototype

Get the idea in front of the person fast. They judge it by using it, so every minute spent before they see it is wasted if they change their mind.

## 1. Build it fast

- Change the real app, not a mockup page, unless there is no app to change.
- Skip new tests, full lint and test runs, plans, specs and long research. This overrides any skill or rule that asks for them, until the person approves.
- Make sensible choices yourself. Ask only when a wrong guess would waste the whole prototype.
- Use the components, icons and styles the app already has, so the feedback is about the idea.
- Cut corners on edge cases, never on safety: no commits, no pushes, no writes to real data, and ask before adding a dependency.
- Check only that it loads and shows what was asked.

## 2. Hand it over

Say where to look, what is faked or missing, and that nothing is committed. Keep it to a few lines, then ask what to change.

## 3. Iterate

Apply feedback the same quick way, as many rounds as it takes. Praise such as "looks cool" is not approval while they are still asking for changes; if it is unclear, ask. If they drop the idea, remove only what the prototype changed.

## 4. Once approved, go back to normal development

The prototype is now the spec for how it should look and behave, not finished code. Go back to how the repo normally works:

1. List what it does, with the edge cases that were skipped.
2. For each, write a test and see it fail without the prototype's code, then write the code properly to pass it.
3. Replace anything faked, and clean up to the repo's rules.
4. Run every check the repo has, and confirm it still looks like what was approved.
5. Commit the way the repo does, when the person says so.
