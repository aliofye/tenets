# Claude Agent SDK

| You are adding… | Put it in |
|---|---|
| A session with Claude | `server/<area>/sessions/<name>.ts`, which calls `query()` and returns plain data ✓ |
| Something agents can do | `server/tools/`, as a name, a description, an input schema and a function ✓ |
| Options, permissions, how a tool reaches the SDK | `server/integrations/claude/` ✓ |
| What a session is told | a Markdown file, filled with `fill` (`bunx tenets copy fill`) |

- **A session is slow, costs money and can say anything.** So it takes a `queryFn` its tests replace, a limit on turns, and an abort signal. Check what it answers with a schema before trusting it.
- **Every session says how it ended** ✓. Return what it gave, or throw with the reason in its result. Leaving the loop with `break` hides whether it finished, ran out of turns or failed.
- **A description is part of the prompt.** Say what the tool does, when to use it and what comes back. An agent sees nothing else of it.
- **Instructions ask; permissions decide.** What an agent must never do is refused by the code that runs the tool, not only by its prompt.
