import { lint } from '../../checks';
import type { Tenet } from '../../engine/types';

const REACT = `declare module 'react' {
  export const useState: <Value>(start: Value) => [Value, (next: Value) => void];
  export const useEffect: (effect: () => void, needs?: unknown[]) => void;
  export const useRef: <Value>(start: Value) => { current: Value };
}
declare module 'react/jsx-runtime' {
  export namespace JSX {
    type Element = object;
    type IntrinsicElements = Record<string, object>;
  }
}
`;

/** What draws, and what does the work. */
export const hookTenets: Tenet[] = [
  {
    id: 'react/a-hook-does-the-work',
    says: 'A component draws; a hook does the work',
    why: 'What a screen shows and where that comes from change for different reasons',
    how: 'Data, calls and state with rules of its own live in a `use<Name>.ts` hook beside the component, which returns plain values and callbacks. A screen calls its hook and hands the result to components that only take props',
  },
  {
    id: 'react/state-lives-once',
    says: 'State lives as low as it can, and once',
    why: 'Two copies of a value disagree sooner or later',
    how: 'Work out what can be worked out from props or other state while drawing, instead of storing it. Server data stays in the query cache, never copied into state',
  },
  {
    id: 'react/hooks-run-the-same-way',
    says: 'Hooks run every time, in the same order, and name what they use',
    why: 'React tells them apart by their order, and runs an effect again only for what it names',
    check: [
      lint({ 'react/rules-of-hooks': 'error', 'react/exhaustive-deps': 'error' }),
      lint({ 'react/globals': 'off' }, { within: ['**/__tests__/**', '**/*.test.*', '**/*.spec.*'] }), // A probe component hands what a hook returned to the test.
    ],
    example: {
      'react.d.ts': REACT,
      'web/Hooks.tsx': `import { useEffect, useState } from 'react';

declare const load: (id: number) => void;

export const Sometimes = ({ open }: { open: boolean }) => {
  if (open) useState(1); // ✗
  return <p>One</p>;
};

export const Forgets = ({ id }: { id: number }) => {
  useEffect(() => {
    load(id); // ✗ needs the id, and doesn't say so below
  }, []);
  return <p>One</p>;
};
`,
    },
  },
  {
    id: 'react/drawing-is-pure',
    says: 'Drawing gives the same picture for the same input, and changes nothing',
    why: 'React may draw at any time, and more than once',
    how: 'Work it out while drawing. Effects are for things outside React: a subscription, a timer, the title of the page. Not for reacting to a prop, or for work a click should do',
    check: lint({ 'react/purity': 'error', 'react/refs': 'error', 'react/set-state-in-effect': 'error' }),
    example: {
      'react.d.ts': REACT,
      'web/Drawing.tsx': `import { useEffect, useRef, useState } from 'react';

export const Random = () => <p>{Math.random()}</p>; // ✗ another answer each time it is drawn

export const ReadsRef = () => {
  const box = useRef(1);
  return <p>{box.current}</p>; // ✗ drawing doesn't follow a ref
};

export const DrawsTwice = ({ id }: { id: number }) => {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    setShown(id); // ✗ work it out while drawing
  }, [id]);
  return <p>{shown}</p>;
};
`,
    },
  },
];
