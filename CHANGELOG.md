# Changelog

What each version changes for a project that uses Tenets, and what to do about it. Earlier versions are in the
[commits](https://github.com/aliofye/tenets/commits/main).

## Unreleased

An update may turn a green check red. `bunx tenets baseline` lets past what is there today.

### Removed

- **Breaking:** `tenets guide --unchecked`. Use `tenets review --all`, which also prints the tenets a check sees only a part of.

### Added

- `tenets review`, which `tenets check` also ends with: it tells the agent to have its diff reviewed, with only the tenets that diff puts in question and no check can tell. `tenets review --done` writes down that it was, so a file is asked about again only when it changes.
- Checks for 41 tenets that were only taught. Where a check sees a part of a tenet, the rest is read for in review, and the guides say `✓ (in part)`.
- The check `requires`: a project that does one thing, and lacks what goes with it.
- `review` on a tenet: the files and the changed lines that put it in question.
- `tanstack-query/error-handling`: a query that failed never reads as an empty one.

### Changed

- `bun test` runs with `--randomize`, so tests that need each other fail. A failure prints the `--seed` that brings its order back.

## 0.7.0

### Added

- `tenets rules` lists every lint rule that is on, and the tenet or preset it comes from.

### Changed

- **Breaking:** format settings live in `bunfig.toml`, not in files of oxfmt.
