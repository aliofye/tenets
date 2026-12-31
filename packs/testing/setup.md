# Setting up: testing

Bun runs the tests, so there is nothing to add for code without a page.

1. For components: `bun add -d @testing-library/react @testing-library/user-event @testing-library/jest-dom jsdom`, and a file that sets up the page, named under `[test] preload` in `bunfig.toml`.
2. For the whole app in a browser: `bunx create-playwright`, with its tests in `e2e/`. Give Bun's runner the folders of the other tests, so it leaves those alone.
3. See it work: write one test that fails, run `bun run test`, then put it right.
