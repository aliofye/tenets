# React

- **A `.tsx` file is a component** ✓, in PascalCase. A hook, a helper or an entry file is `.ts`.
- **A component draws; a hook does the work.** Data, calls and state with rules of its own live in a `use<Name>.ts` hook beside the component, which returns plain values and callbacks. The component never sees the query library ✓ or the API client ✓.
- **A screen is a small container:** it calls its hook and hands the result to components that only take props.
- **State lives as low as it can,** and once: what can be worked out from props or other state is worked out while drawing, not stored. Server data stays in the query cache, never copied into state.
- **Effects** are for things outside React: a subscription, a timer, the page's title. Not for reacting to a prop or for work a click should do.
- **An optional callback** is an optional prop: never pass `() => {}` ✓.
- **Every screen has four states:** loading, empty, failed and full. Write all four.
