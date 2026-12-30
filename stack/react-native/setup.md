# Setting up: react-native

Expo makes the app, then its files move to where this project keeps them.

1. In the project's folder: `bunx create-expo-app@latest expo-new --template blank-typescript --no-install`
2. Move `app.json`, `index.ts` and `assets/` to the top of the project first, since Expo's installer reads and changes `app.json`. `App.tsx` goes to `mobile/app/App.tsx`. Leave its `LICENSE`, `AGENTS.md` and `.claude/` behind.
3. Install `expo` at the version in `expo-new/package.json`, then the rest it lists with `bunx expo install`, which picks versions that fit, and `@types/react` with `--dev`. Skip `typescript`: Tenets brings it.
4. Adjust them:
   - `app.json`: the app's `name` and `slug`, and `"updates": { "enabled": false }` until the app uses Expo's updates. Remove `userInterfaceStyle`, which needs a package of its own, until the app has a dark look.
   - `index.ts` imports `./mobile/app/App`, and `App` is a named export with its styles below it.
   - `tsconfig.json`: `expo/tsconfig.base` goes first in `extends`. Remove all of `compilerOptions`: what `extends` names sets them.
   - `.gitignore`: add what Expo's has and the project's lacks.
   - `package.json`: `"main": "index.ts"`, and the script `"dev:mobile": "expo start"`.
5. Delete `expo-new/`.
6. See it work: `bunx expo export --platform ios --output-dir dist` builds it without a phone, then `bun run dev:mobile`.

With a web app in the same project, keep both sets of `types` and `lib`.
