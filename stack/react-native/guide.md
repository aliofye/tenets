# React Native

The app is in `mobile/`, built with Expo, and `bun run dev:mobile` starts it:

| You are adding… | Put it in |
|---|---|
| A screen, or anything one feature uses | `mobile/features/<feature>/`: its components, hooks and tests |
| A component several features use | `mobile/components/`, which imports no feature ✓ |
| A helper without any drawing | `mobile/lib/`, which imports no feature ✓ |
| A call to the server | `mobile/api/`, one typed client. Only hooks use it ✓ |
| The app's frame and navigation | `mobile/app/` |

- **From `server/` it takes only the contract** ✓: types from `server/contracts/` or the API's own, with `import type`. The server is then free to change everything else. Code the web app runs too goes in `shared/`.
- **Styles** sit at the bottom of a component's file, in one `StyleSheet.create`.
- **Add a package that has native code** with `bunx expo install`, which picks the version that fits.
- **Tests cover the logic in `.ts` files.** Vitest can't draw React Native components: add `jest-expo` if you want to test those.
