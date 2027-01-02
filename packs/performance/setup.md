# Setting up: performance

Needs a web app that is already there.

1. Give what people download a budget, with [size-limit](https://github.com/ai/size-limit): add `size-limit` and `@size-limit/file`, and in `package.json` name the files a first visit loads and the most they may weigh, a little over what they weigh today: `"size-limit": [{ "path": "dist/main-*.js", "limit": "200 kB" }]`. Leave out what loads later, or splitting the code would change nothing.
2. Run it after the build, in the workflow that checks a push.
3. For a page that must show fast, hold its load times too, with [Lighthouse CI](https://github.com/GoogleChrome/lighthouse-ci): an `assert` in `lighthouserc.json`.
4. See it fail: set the limit under what the app weighs, run it, and put it back.
