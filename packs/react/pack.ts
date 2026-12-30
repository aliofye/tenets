import { lines, lint } from '../../checks';
import type { Check, Files, Pack, Tenet } from '../../engine/types';
import { typescript } from '../typescript/pack';
import { hookTenets } from './hookTenets';

/** Whether the source exports a component: a PascalCase const or function, or a class, by name or by default. */
const exportsComponent = (source: string): boolean => /^export (?:default )?(?:(?:const|function|class) )?[A-Z][a-z]\w*/m.test(source);

const componentFiles: Check = {
  finds: (repo) =>
    repo.modules
      .filter((file) => /\.[jt]sx$/.test(file) && !exportsComponent(repo.read(file) ?? ''))
      .map((file) => ({ file, says: `exports no component, so it should be ${file.endsWith('.tsx') ? '.ts' : '.js'}` })),
};

const plainJsx: Files = {
  'react.d.ts':
    "declare module 'react/jsx-runtime' {\n  export namespace JSX {\n    type Element = object;\n    type IntrinsicElements = Record<string, object>;\n  }\n}\n",
  'web/Plain.tsx': `declare const Row: (props: { name: string; wide?: boolean }) => object;

export const Wrapped = () => <><Row name="one" /></>; // ✗
export const Unclosed = () => <Row name="one"></Row>; // ✗
export const TextStyle = () => <p style="color: red">One</p>; // ✗
export const Braces = () => <Row name={'one'} />; // ✗
export const SaysTrue = () => <Row name="one" wide={true} />; // ✗
`,
};

const tenets: Tenet[] = [
  {
    id: 'react/tsx-is-a-component',
    says: 'A `.tsx` file is a component',
    why: 'You can then tell what draws from what works by the name of the file',
    how: 'A hook, a helper or an entry file is `.ts`',
    check: componentFiles,
    example: {
      'web/Card.tsx': 'export const Card = () => null;\n',
      'web/App.tsx': 'const App = () => null;\nexport default App;\n',
      'web/Broken.tsx': 'export class Broken extends Component {}\n',
      'web/status.tsx': "export const STATUS = 'x'; // ✗\n",
    },
  },
  ...hookTenets,
  {
    id: 'react/no-empty-callbacks',
    says: 'An optional callback is an optional prop',
    why: 'A callback that does nothing makes the component offer what does nothing',
    how: 'Leave the prop out, instead of passing `() => {}`',
    check: lines({ pattern: /=\{\(\) => \{\}\}/, files: ['**/*.tsx', '**/*.jsx'] }),
    example: {
      'web/Card.tsx': 'export const Card = () => <Button onClick={() => {}} />; // ✗\nexport const Fine = () => <Button onClick={() => save()} />;\n',
    },
  },
  {
    id: 'react/plain-jsx',
    says: 'Markup says each thing the short way',
    why: 'What is there then means something',
    check: lint({
      'react/jsx-no-useless-fragment': 'error',
      'react/self-closing-comp': 'error',
      'react/style-prop-object': 'error',
      'react/jsx-curly-brace-presence': 'error',
      'react/jsx-boolean-value': 'error',
      'react/react-in-jsx-scope': 'off', // The react-jsx transform needs no React in scope.
    }),
    example: plainJsx,
  },
  {
    id: 'react/four-states',
    says: 'Every screen has four states: loading, empty, failed and full',
    why: 'The one you leave out is the one a person meets on a bad day',
    how: 'Write all four',
  },
];

export const react = (): Pack => ({
  name: 'react',
  about: 'Rules for components and hooks, wherever they are drawn',
  directory: import.meta.dirname,
  needs: [typescript()],
  detects: { packages: ['react'] },
  tenets,
});
