# React

- **A `.tsx` file is a component**, in PascalCase. A hook, a helper or an entry file is `.ts`.
- **A component draws.** Its data and calls live in a `use*.ts` hook beside it.
- **Effects** are for things outside React. What can be worked out while drawing is worked out there, not set in an effect.
- **An optional callback** is an optional prop: never pass `() => {}`.
