# Setting up: testing

Bun runs the tests, so there is nothing to add for code without a page.

1. For components: `bun add -d @testing-library/react @testing-library/user-event happy-dom`, and `environment = "happy-dom"` under `[test]` in `bunfig.toml`, which gives each test a page.
2. For the whole app in a browser: `bunx create-playwright`, with its tests in `e2e/`. Give Bun's runner the folders of the other tests, so it leaves those alone.
3. See it work: write one test that fails, run `bun run test`, then put it right.
