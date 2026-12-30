# Electrobun

`desktop/` is a thin shell: it finds or starts the app's server and opens its page in a window. Everything a person works with stays in `web/` and `server/`.

| You are adding… | Put it in |
|---|---|
| A window, the menu, the Dock, a system notification | `desktop/src/` ✓, the only place that knows Electrobun |
| How the app is built and packed | `desktop/electrobun.config.ts` and a script in `scripts/` |
| A screen, or what a button does | `web/` and `server/`, as if there were no desktop app ✓ |

- **The page is a web page.** It works in a browser too, so test it there, and never let it need the window to do its job.
- **The server ends with the app, even one that is force quit.** Start it with `startTied` (`bunx tenets copy tied`). A `kill` as the app closes never runs when it crashes.
- **An app opened from Finder has none of the terminal's variables,** so programs it runs are not found. Read them with `terminalEnv` (`bunx tenets copy terminalEnv`), and don't make the window wait for them.
- **Look before starting.** The app may be up already, or another program may have its port: ask the address who answers, and say so in a notification when it isn't yours. The Dock icon clicked twice must not start two.
- **Links out open in the person's browser,** and only `http` and `https` ones.
- **Its web view is the system's, not Chrome.** On a Mac that is WebKit, which draws, scrolls and leaks in its own ways. See changes in the real window, and measure there: `tenets perf` does with `macWindow`.
- **Keep native code to what nothing else can do,** and load it so that the app still opens when it fails.
