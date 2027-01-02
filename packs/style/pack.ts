import { colocatedTests, filenameCase, lint } from '../../checks';
import type { Case } from '../../checks';
import type { FilePattern, Pack, Tenet } from '../../engine/types';
import { COLOCATION } from '../sources';
import { typescript } from '../typescript/pack';
import { builtIns } from './builtInTenet';
import { routedPages } from './fileRouters';
import { sizeTenets } from './sizeTenets';
import type { Sizes } from './sizeTenets';
import { strictTenets } from './strictTenets';
import { writingTenets } from './writingTenets';

export type StyleOptions = Sizes & {
  /** The case files are named in, by where they are: the first place that holds a file decides. */
  fileNames?: Record<FilePattern, Case>;
};

const FILE_NAMES: Record<FilePattern, Case> = {
  '**/main.tsx': 'camelCase',
  '**/index.tsx': 'camelCase',
  '**/*.tsx': 'PascalCase',
  '**/*.jsx': 'PascalCase',
  '**/*.ts': 'camelCase',
  '**/*.js': 'camelCase',
};
const NAMED = {
  'web/Price.tsx': '\n',
  'web/main.tsx': '\n',
  'web/priceTag.tsx': '// ✗\n',
  'server/runStore.ts': '\n',
  'server/OrderStore.ts': '// ✗\n',
  'server/run-store.test.ts': '// ✗\n',
};

const named = (fileNames: Record<FilePattern, Case>): Tenet => ({
  id: 'style/filename-case',
  says: `Files are named one way: ${Object.entries(fileNames)
    .map(([place, wanted]) => `\`${place}\` in ${wanted}`)
    .join(', ')}`,
  why: 'You can then guess the name of a file, and tell from it what is inside',
  check: filenameCase(fileNames, routedPages),
  // The example is of the usual names.
  ...(fileNames === FILE_NAMES ? { example: NAMED } : {}),
});

const besideTests: Tenet = {
  id: 'style/colocated-tests',
  source: COLOCATION,
  says: 'A test sits beside the one file it tests, and is named after it: `price.test.ts` for `price.ts`',
  why: 'You then find it, move it and delete it with the file',
  how: 'One that goes through the whole app tests no one file, and is in `e2e/`',
  check: colocatedTests(),
  example: { 'a/one.ts': '\n', 'a/one.test.ts': '\n', 'a/one.more.test.ts': '// ✗\n', 'a/two.tsx': '\n', 'a/two.test.ts': '// ✗ two.tsx has two.test.tsx\n' },
};

const jsxShorthand: Tenet = {
  id: 'style/jsx-shorthand',
  says: 'JSX says each thing the short way',
  why: 'What is there then means something',
  check: lint({
    'react/jsx-no-useless-fragment': 'error',
    'react/self-closing-comp': 'error',
    'react/jsx-curly-brace-presence': 'error',
    'react/jsx-boolean-value': 'error',
    'react/jsx-fragments': 'error',
    'react/no-unescaped-entities': 'error',
    'react/jsx-pascal-case': ['error', { allowAllCaps: true, allowNamespace: true }],
    // Naming a rule of React's turns this on too, and the react-jsx transform needs no React in scope.
    'react/react-in-jsx-scope': 'off',
  }),
  example: {
    'react.d.ts':
      "declare module 'react/jsx-runtime' {\n  export namespace JSX {\n    type Element = object;\n    type IntrinsicElements = Record<string, object>;\n  }\n}\n",
    'web/Plain.tsx': `declare const Row: (props: { name: string; wide?: boolean }) => object;
declare const Big_Row: () => object;
declare const React: { Fragment: (props: { children: object[] }) => object };

export const Wrapped = () => <><Row name="one" /></>; // ✗
export const Unclosed = () => <Row name="one"></Row>; // ✗
export const Braces = () => <Row name={'one'} />; // ✗
export const SaysTrue = () => <Row name="one" wide={true} />; // ✗
export const Long = () => <React.Fragment><Row name="one" /><Row name="two" /></React.Fragment>; // ✗
export const Straight = () => <p>It's one</p>; // ✗ write ’
export const Odd = () => <Big_Row />; // ✗
`,
  },
};

/** One opinion out of many. Leave it out, or take it with sizes of your own. */
export const style = ({ fileNames = FILE_NAMES, ...sizes }: StyleOptions = {}): Pack => ({
  name: 'style',
  about: 'An opinion on how code reads: small, plain and written one way',
  directory: import.meta.dirname,
  opinionated: true,
  needs: [typescript()],
  tenets: [...sizeTenets(sizes), ...writingTenets, ...strictTenets, builtIns, jsxShorthand, named(fileNames), besideTests],
});
