# Performance

`bunx tenets perf` builds the app, runs it on made-up data in a hidden browser or Mac window, and fails when it starts slowly, leaks,
or works while nobody touches it: more than its budget under `perf` in `tenets.config.ts`. Run it before committing a change to what people load, a dependency, or
anything done on a timer or kept in memory, and say what it measured.

A new page that shows a lot, or stays open for long, gets an entry of its own, with as much made-up data as a well-used app has.
