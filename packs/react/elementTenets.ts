import { lint } from '../../checks';
import type { Tenet } from '../../engine/types';
import { allOn } from '../sources';
import { learn } from './learn';
import { REACT } from './typesOfReact';

const buttons = `interface Props {
  label: string;
}

export const Cancel = () => <button>Cancel</button>; // ✗ sends the form it is in
export const Tick = () => <input type="checkbox" checked />; // ✗ nobody can untick it, and nothing says so
export const Seen = () => <input type="checkbox" checked readOnly />;
export const Button = ({ label, ...props }: Props) => (
  <button type="button" {...props}>
    {label}
  </button>
);
`;

const legacy = `import { Children, cloneElement, Component } from 'react';

export class Price extends Component { // ✗
  override render = () => <p>1</p>;
}
export const count = (children: object) => Children.count(children); // ✗
export const wide = (item: object) => cloneElement(item, { wide: true }); // ✗
`;

const nameless = `import { memo } from 'react';

export const Price = memo(() => <p>1</p>); // ✗
const PlainTotal = () => <p>2</p>;
export const Total = memo(PlainTotal);
`;

/** What React asks of the elements a component draws, and of the component itself. */
export const elementTenets: Tenet[] = [
  {
    id: 'react/button-has-type',
    says: 'A button says its `type`, and a field that is set says what changes it',
    why: 'A button without one sends the form it is in, and a field React sets by itself cannot be changed',
    how: 'Write `type="button"`, in a shared button too, before its `{...props}`. A field nobody is to change is `readOnly`',
    source: [
      learn('<button>', 'reference/react-dom/components/form'),
      learn('<input>', 'reference/react-dom/components/input#controlling-an-input-with-a-state-variable'),
    ],
    check: lint(allOn('react/button-has-type', 'react/checked-requires-onchange-or-readonly'), { ignoreTests: true }),
    example: { 'react.d.ts': REACT, 'web/Buttons.tsx': buttons },
  },
  {
    id: 'react/no-legacy-apis',
    says: 'Nothing React calls legacy is used',
    why: 'It is kept for old code, and is easy to break without noticing',
    how: 'Write a function in place of a class, unless it catches errors. Hand down a list, a function that draws, or a context in place of `Children` and `cloneElement`',
    source: learn('Legacy React APIs', 'reference/react/legacy'),
    check: lint(allOn('react/prefer-function-component', 'react/no-clone-element', 'react/no-react-children')),
    example: { 'react.d.ts': REACT, 'web/Price.tsx': legacy },
  },
  {
    id: 'react/display-name',
    says: 'Every component has a name',
    why: 'An error and the developer tools otherwise call it Anonymous',
    how: 'Give the function a name of its own, and hand that to `memo`',
    source: { name: 'eslint-plugin-react, display-name', url: 'https://github.com/jsx-eslint/eslint-plugin-react/blob/master/docs/rules/display-name.md' },
    check: lint(allOn('react/display-name'), { ignoreTests: true }),
    example: { 'react.d.ts': REACT, 'web/Price.tsx': nameless },
  },
];
