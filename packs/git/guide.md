# Commits

A commit checks the code and runs the tests that import what changed, and a push runs everything, so there is no need to run the checks yourself in between. When one fails, fix the code: change a tenet only when the person asks, or the tenet is wrong, and say so.

## The changelog

CHANGELOG.md is for the people who use the project. Commits are what you write it from, and never its text. When you release, give `Unreleased` the name of the version, and read it as they will:

- A version opens with a line on what it is about, when there is something to say.
- Entries are grouped: changed, added, deprecated, removed, fixed, security. What breaks something comes first.
- An entry says what is different for the person, why that matters, and what to do, if anything.
- Commits that belong together are one entry.
- Compare with the last release. What was added and then fixed since is only added, as nobody saw it broken.

`bunx tenets changelog <version>` prints the section of a version, for the notes of its release.

## The tenets
