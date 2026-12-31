import { lint } from '../../checks';
import type { Tenet } from '../../engine/types';

const TESTS = ['**/__tests__/**', '**/*.test.*', '**/*.spec.*'];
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

const learn = (name: string, page: string) => ({ name: `React, ${name}`, url: `https://react.dev/${page}` });

/** What React asks of components and hooks. */
export const hookTenets: Tenet[] = [
  {
    id: 'react/custom-hooks',
    says: 'Logic lives in custom hooks, and components say what to show',
    why: 'The component then says what it wants, and the hook hides how the browser, the network or a subscription does it',
    how: 'Move an effect, a call or state with rules of its own to a `use<Name>` hook beside the component, which returns plain values and callbacks',
    source: learn('Reusing Logic with Custom Hooks', 'learn/reusing-logic-with-custom-hooks'),
    // React's docs leave a small effect where it is, so this points and stops nobody.
    severity: 'warn',
    check: lint({ 'tenets/effects-in-hooks': 'error' }, { ignoreTests: true }),
    review: { files: ['**/*.tsx'], changes: /\buse[A-Z]\w*\(/ },
    example: {
      'react.d.ts': REACT,
      'web/Clock.tsx': `import { useEffect } from 'react';

declare const start: () => () => void;

export const useClock = () => {
  useEffect(() => start(), []);
};
export const Clock = () => {
  useEffect(() => start(), []); // ✗
  return <p>One</p>;
};
`,
    },
  },
  {
    id: 'react/minimal-state',
    says: 'State is minimal, and each piece has one owner',
    why: 'Two copies of a value disagree sooner or later',
    how: 'Compute while rendering what can be computed from props or other state. When two components need it, lift it to their closest common parent',
    source: [
      learn('Choosing the State Structure', 'learn/choosing-the-state-structure'),
      learn('Sharing State Between Components', 'learn/sharing-state-between-components'),
    ],
    review: { changes: /useState|useReducer|createContext/ },
  },
  {
    id: 'react/no-contradictory-state',
    says: 'What excludes each other is one `status`, not a flag for each',
    why: 'Two flags can both be true, and the page then loads and fails at once',
    how: "`useState<'typing' | 'sending' | 'sent'>('typing')`. A union that holds what goes with each case is better still",
    source: learn('Choosing the State Structure', 'learn/choosing-the-state-structure'),
    check: lint({ 'tenets/contradictory-state': 'error' }, { ignoreTests: true }),
    review: { changes: /useState|useReducer/ },
    example: {
      'useSend.ts': `import { useState } from 'react';

export const useSend = () => {
  const [isSending, setIsSending] = useState(false);
  const [isSent, setIsSent] = useState(false); // ✗
  const [isOpen, setIsOpen] = useState(false);
  return { isSending, setIsSending, isSent, setIsSent, isOpen, setIsOpen };
};
`,
    },
  },
  {
    id: 'react/rules-of-hooks',
    says: 'Hooks follow the Rules of Hooks, and list their dependencies',
    why: 'React tells hooks apart by their order, and runs an effect again only for what it lists',
    source: learn('Rules of Hooks', 'reference/rules/rules-of-hooks'),
    // Playwright calls what a fixture hands over `use`, which is no hook.
    check: lint({ 'react/rules-of-hooks': 'error', 'react/exhaustive-deps': 'error' }, { ignoreTests: true }),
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
    id: 'react/components-are-pure',
    says: 'Components and hooks are pure',
    why: 'React may render at any time, and more than once, and the React Compiler relies on it',
    how: 'Compute while rendering, and change nothing: props and state are immutable, a ref is read in a handler or an effect, and an error in a child is caught by an error boundary',
    source: [
      learn('Components and Hooks must be pure', 'reference/rules/components-and-hooks-must-be-pure'),
      learn('eslint-plugin-react-hooks, recommended rules', 'reference/eslint-plugin-react-hooks#recommended'),
    ],
    check: [
      lint({
        'react/purity': 'error',
        'react/refs': 'error',
        'react/immutability': 'error',
        'react/set-state-in-render': 'error',
        'react/static-components': 'error',
        'react/error-boundaries': 'error',
      }),
      lint({ 'react/react-in-jsx-scope': 'off' }), // The react-jsx transform needs no React in scope.
      lint({ 'react/globals': 'off' }, { files: TESTS }), // A probe component hands what a hook returned to the test.
    ],
    example: {
      'react.d.ts': REACT,
      'web/Pure.tsx': `import { useRef, useState } from 'react';

export const Random = () => <p>{Math.random()}</p>; // ✗ another answer each time

export const ReadsRef = () => {
  const box = useRef(1);
  return <p>{box.current}</p>; // ✗ rendering doesn't follow a ref
};

export const ChangesProps = ({ order }: { order: { total: number } }) => {
  order.total = 2; // ✗
  return <p>{order.total}</p>;
};

export const Loops = () => {
  const [count, setCount] = useState(0);
  setCount(1); // ✗ renders again, for ever
  return <p>{count}</p>;
};

export const MakesOne = () => {
  const Inner = () => <p>One</p>;
  return <Inner />; // ✗ a new component each time, which loses its state
};

export const CatchesNothing = () => {
  try {
    return <Loops />; // ✗ it renders later, outside this try
  } catch {
    return <p>Failed</p>;
  }
};
`,
    },
  },
  {
    id: 'react/you-might-not-need-an-effect',
    says: 'Effects are only for synchronizing with something outside React',
    why: 'An effect that sets state renders twice, and shows the old value in between',
    how: 'Compute it while rendering, or do it in the event handler. An effect is for a subscription, a timer or the title of the page, and cleans up after itself',
    source: learn('You Might Not Need an Effect', 'learn/you-might-not-need-an-effect'),
    check: lint({ 'react/set-state-in-effect': 'error' }),
    example: {
      'react.d.ts': REACT,
      'web/Effect.tsx': `import { useEffect, useState } from 'react';

export const RendersTwice = ({ id }: { id: number }) => {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    setShown(id); // ✗ compute it while rendering
  }, [id]);
  return <p>{shown}</p>;
};
`,
    },
  },
];
