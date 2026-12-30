# Setting up: performance

Needs a web app that is already there, and Google Chrome or a browser made from it. An app people use in a Mac window (Electrobun, Tauri) is better measured in the web view it has there: `macWindow: {}` does that, on a Mac with Xcode's command line tools.

1. Add `perf` to `tenets.config.ts`:
   - `build` and `start`: the commands for the app as people get it, not the development server.
   - `url`: where it answers, on a port nothing else uses. `env` gives the app that port, and `home`, an empty folder, for its data.
   - `prepare`: fills `home` with as much made-up data as a well-used app has. Never point it at real data.
   - `pages`: the plainest first, since the others are visited from it to see what they leave behind. Each has a `ready` selector for something only it has, there once its data is. `act` runs a script that puts the page to work, such as a click that shows all of a long list, `wheel` scrolls a part of it, and `stay` watches that a page busy while open stops growing.
   - `also`: anything else, such as the size of a file, each with a function that takes the measure.
2. `package.json` scripts: `"perf": "tenets perf"`.
3. Run it three times. Set each page's `most` about a third over the highest number, so noise passes and a real step up doesn't.
4. See it fail: put a `setInterval` with no cleanup in one page, run it, and take it out again.
