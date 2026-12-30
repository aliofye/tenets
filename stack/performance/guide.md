# Performance

`bunx tenets perf` builds the app, runs it on made-up data in a hidden browser or Mac window, and fails when it costs more than its
budget under `perf` in `tenets.config.ts`. Run it before committing a change to what people load, a dependency, or
anything done on a timer or kept in memory, and say what it measured.

- **When one is over, find what grew.** Raise a budget only for a cost the feature is worth, in the commit that adds it, with the reason. A budget raised to pass is a budget gone.
- **What a visit leaves behind** is the one to fear: a listener, a timer or a cache still holds a page nobody is on, and a day of use fills the memory. Undo in an effect's cleanup whatever the effect began.
- **A page nobody touches does nothing.** CPU at rest means a timer or an animation that should stop when it isn't seen.
- **Load a screen's code with the screen,** and look at what a package weighs before adding it.
- **A new page that shows a lot, or stays open for long, gets an entry of its own,** with as much made-up data as a well-used app has.
- **Measure before making something faster,** and after. If the number didn't move, take the change out.
