# Architecture

Good structure makes the next change cheap: one reason to change touches one place, and whoever makes the change can
tell which place without reading the rest. Each law below serves that. When two seem to pull apart, choose what keeps
the next change smaller, and write the choice down. ✓ marks what a check enforces; the rest is yours to keep.

## 1. Details depend on decisions ✓

What the app decides (its rules, its services) never imports how it is reached (HTTP, a screen, a command) or what it
uses (a database, a vendor).

- **Why:** the details change most and matter least. If a decision imports one, every change to the detail puts the decision at risk, and the decision can't be tested without it.
- **How:** entry points call services, services call what they need, and data comes back plain. When something below needs to reach up, pass it in.
- **You broke it when** a test of a rule needs a server, a browser or a database.

## 2. Every outside system has one door ✓

A vendor, a database, another program: one folder knows it, and the rest asks that folder in the app's own words.
The same goes for work that must happen in one way only.

- **Why:** it will change, fail or be replaced on its own schedule. With one door, that is one folder's problem.
- **How:** name the operation for what the app wants (`openChange`, not `ghPrCreate`), return the app's types, and list the door under `doors` in `tenets.config.ts` with who may use it.
- **You broke it when** the vendor's name or types turn up in a service or on a screen.

## 3. Work it out in one place, act in another ✓

Code either computes from what it is given, or touches the world. A service reads, hands the data to the first kind,
and writes what comes back.

- **Why:** what only computes gives the same answer every time. It is tested with plain values, and can be moved, cached or run twice without a thought.
- **How:** the time, chance and settings are inputs too, so pass them in. List these modules under `pure`.
- **You broke it when** a test has to fake the clock or a file to check a sum.

## 4. Check at the edge, trust inside

Whatever comes in (a request, a file, a model's answer) becomes a typed value, or an error, where it enters.

- **Why:** a check in the middle protects one path, and says nobody knows what is true. Checked once at the edge, a wrong value can't get in.
- **How:** parse with a schema, and make states that can't happen impossible to write: a union of the real cases, not five optional fields.
- **You broke it when** the same `if (!value)` appears three calls deep.

## 5. One owner for each fact and each decision

A type, a limit, a list of states, who may do what: decided once, by the side that owns the data, and sent to the rest.

- **Why:** two copies agree only on the day they are written. After that a button offers what the server refuses.
- **How:** search before you write one. The server sends what can be done, not the state for a screen to work it out from. What can be computed isn't stored.
- **You broke it when** one change to a rule needs the same edit in two files.

## 6. Every failure has somewhere to go ✓

It reaches the person where they would look, in words that say what to do; or it is thrown or returned to a caller
that handles it, cause kept; or it is logged with what failed and why, when nobody is waiting; or it is dropped on
purpose, under a `// Dropped: <reason>` line.

- **Why:** a failure nobody hears of is found by a customer, weeks later, with no trace of the cause.
- **You broke it when** a `catch` returns an empty list, and "none" and "couldn't look" read the same.

## 7. Read, wait, write is a race

Between reading something and writing what you made of it, someone else can write too.

- **Why:** it works in every test, then loses a person's change on a busy day.
- **How:** one write that states what it expects to find, or one queue per thing that changes. Work that may run twice must do no harm the second time. Whatever starts long work owns stopping it and cleaning up.

## 8. Grow by need, and split by reason ✓

- **Together what changes together:** a feature's screen, logic and tests are one folder. It moves to a shared one when a second feature really uses it.
- **Two of the same are a coincidence, three are a pattern.** The wrong shared piece costs more than a copy, because everyone who uses it has to agree on every change.
- **Split a file by its reasons to change,** never by its length alone. Two halves that always change together are one thing.
- **No option, layer or fallback for a need nobody has,** and nothing left behind that nobody calls ✓. No circles ✓: two modules that need each other are one, or a third beneath them is missing.
- **A dependency is a decision:** you take on its bugs, its updates and its ideas. Use what is there first, and ask.

## Changing what is there

1. **Find the owner.** Read the code and what calls it, and say in a sentence where this change belongs. If the honest answer is two places, law 5 is broken: fix that first.
2. **Fix the cause,** where it starts, not each place it shows.
3. **Make the change easy, then make the easy change,** as two commits. The first alters nothing a person can see.
4. **Test what it does,** through what the module exports, so the test survives the next rewrite.
5. **Write down why,** in `docs/architecture.md`, when the next person would wonder: what was decided, what was turned down, and what would make you decide again.

A check that stops you is usually right about the design: look for the missing piece before asking for an exception. A
real exception goes in `tenets.config.ts` with its reason, and is reported once it isn't needed.
