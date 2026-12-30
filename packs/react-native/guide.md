# React Native

The app is in `{mobile}/`, built with Expo, and `bun run dev:mobile` starts it:

| You are adding… | Put it in |
|---|---|
| A screen, or anything one feature uses | `{mobileFeatures}/<feature>/`: its components, hooks and tests |
| A component several features use | `{mobileComponents}/` |
| A helper without any drawing | `{mobileLib}/` |
| A call to the server | `{mobileApi}/`, one typed client that only hooks use |
| The app's frame and navigation | `{mobileFrame}/` |

Code the web app runs too goes in `{shared}/`.
