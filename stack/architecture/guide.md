# Architecture

How to split a codebase so that a person or an agent can change one part without reading the rest. Rules marked ✓ are
checked; the others are yours to keep.

## Where code goes

- **By feature first, by kind second.** What changes together sits together: a feature's screen, logic and tests are in one folder. Only what several features use moves out to a shared folder.
- **Imports go one way** ✓: from the app, to its features, to what they share, to the outside world's adapters. Never back up, and never in a circle ✓. When two parts need each other, the piece both use belongs below them.
- **Before adding a file, look for its place.** Read the folder names and one neighbor, and follow what is there. A new top-level folder is a decision: write it down in `docs/architecture.md`.

## What a module does

- **One kind of work each.** A module reads (a database, a file, the network), or works something out, or writes. A service puts those together. What works something out takes data and returns data, so it needs no fakes to test.
- **The outside world stays at the edge.** Each system the app talks to (a database, another service, git, the clock) has one folder that knows it. The rest calls what that folder names, in the app's own words, and never sees the vendor's types.
- **Pass in what a module depends on** when a test must replace it, instead of reaching for it inside.
- **Hide how, show what.** Export the few functions others need. If a caller has to know the order to call them in, make it one function.

## Who decides

- **One source for each fact.** A type, a rule, a list of statuses or a limit is written once and imported. Before writing one, search for it.
- **The side that owns the data decides.** The server works out what a person may do and sends it; the app shows that, instead of working it out again.
- **Check what comes in once, at the edge** (a request, a file, another service's answer), and trust the types inside.
- **Send a screen its shape,** not the raw records for it to dig through.

## When things fail

Every failure does one of these ✓:

1. It reaches the person, where they would look, in words that say what to do.
2. It is returned or thrown to a caller that handles it, with the cause kept.
3. It is logged with what failed and why, when nobody is waiting on it.
4. It is dropped on purpose, with a `// Dropped: <reason>` line above it.

**Read, wait, then write** needs care: two of them at once lose one's write. Run them one after another for the same thing, or write in one step that checks nothing changed.

## Keeping it small

- **Build what is asked, not what might be.** No option, layer or helper for a need nobody has yet. The second use shows what to share, and the third is when to share it.
- **Nothing left behind** ✓: when code has no caller, delete it, and old names with it.
- **Split by what a piece does,** when a file does two things or passes its limit ✓. A split that leaves two files that always change together is no split.
- **A dependency is a decision.** Look at what the project has first, and ask before adding one.

## Changing code that is there

1. Read the code you will change and what calls it, then say in a sentence where the change belongs. If that is two places, find out why.
2. Fix the cause where it starts, not each place it shows.
3. If the change doesn't fit the structure, change the structure first, in a commit of its own that alters nothing a person sees.
4. Test what the change does, through the module's own exports, beside the file it is in.
5. If you decided something the next person would wonder about, add it to `docs/architecture.md` in the same commit.
