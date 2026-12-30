# React Native

The app is in `mobile/`, built with Expo, and `bun run dev:mobile` starts it:

- `mobile/app/` puts the app together: its screens and what they all need.
- `mobile/features/<feature>/` holds everything for one feature, and `mobile/components/` and `mobile/lib/` what many features use. Those two never import a feature.
- Styles sit at the bottom of a component's file, in one `StyleSheet.create`.
- Add a package that has native code with `bunx expo install`, which picks the version that fits.

Tests cover the logic in `.ts` files. Vitest can't draw React Native components: add `jest-expo` if you want to test those.
