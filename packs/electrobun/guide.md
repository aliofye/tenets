# Electrobun

`{desktop}/` is a thin shell: it finds or starts the app's server and opens its page in a window. Everything a person works with stays in `{web}/` and `{server}/`.

| You are adding… | Put it in |
|---|---|
| A window, the menu, the Dock, a system notification | `{desktop}/src/` |
| How the app is built and packed | `{desktop}/electrobun.config.ts` and a script in `{scripts}/` |
| A screen, or what a button does | `{web}/` and `{server}/`, as if there were no desktop app |
