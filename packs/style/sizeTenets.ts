import { lint } from '../../checks';
import type { Files, Tenet } from '../../engine/types';

/** How big things may get. */
export type Sizes = {
  /** Lines in a function, nested ones counted on their own: 30 when not said. */
  functionLines?: number;
  /** Lines in a function of a `.tsx` file, where markup takes lines without adding logic: 40. */
  componentLines?: number;
  /** Lines in a file: 400. */
  fileLines?: number;
  /** Lines in a `.tsx` file: 300. */
  componentFileLines?: number;
  /** Letters in a name, but for a few common short ones: 3. */
  nameLetters?: number;
};

const COMPONENTS = ['**/*.tsx', '**/*.jsx'];
const maxLines = (max: number) => ({ 'max-lines': ['error', { max, skipBlankLines: false, skipComments: false }] });

const steps = (count: number): string => Array.from({ length: count }, (_, index) => `  step(${index});\n`).join('');

const LONG_WAYS = `export const tangled = (one: number, two: number) => // ✗ too many ways through
  step(one && 1, one && 2, one && 3, one && 4, one && 5, one && 6, one && 7, two && 8, two && 9, two && 10, two && 11, two && 12, two && 13, two && 14, two && 15);

export const deep = (one: number) => {
  if (one > 1) {
    if (one > 2) {
      if (one > 3) {
        if (one > 4) {
          if (one > 5) { // ✗
            step(one);
          }
        }
      }
    }
  }
};

export const greedy = (one: number, two: number, three: number, four: number, five: number) => step(one, two, three, four, five); // ✗

declare const then: (next: () => void) => void;
export const nested = () => {
  then(() => {
    then(() => {
      then(() => {
        then(() => { // ✗
          step(1);
        });
      });
    });
  });
};
`;

const functionExample = (most: number): Files => ({
  'size.ts': `declare const step: (...all: number[]) => number;\n\nexport const long = () => { // ✗ too many lines\n${steps(most)}};\n\n${LONG_WAYS}`,
});

const STANDARD = { functionLines: 30, componentLines: 40, fileLines: 400, componentFileLines: 300, nameLetters: 3 };
type All = Required<Sizes>;

const smallFunctions = ({ functionLines, componentLines }: All): Tenet => ({
  id: 'style/small-functions',
  says: `A function has at most ${functionLines} lines (${componentLines} in a \`.tsx\` file), 4 parameters, 4 levels and 15 ways through`,
  why: 'You can then read it in one go. Functions inside it count on their own',
  how: 'Split it by what it does, not by trimming it',
  check: [
    lint({ 'tenets/function-length': ['error', { max: functionLines }], 'max-nested-callbacks': ['error', 3] }, { ignoreTests: true }),
    lint({ 'tenets/function-length': ['error', { max: componentLines }] }, { files: COMPONENTS, ignoreTests: true }),
    lint({ complexity: ['error', 15], 'max-depth': ['error', 4], 'max-params': ['error', 4] }),
  ],
  example: functionExample(functionLines),
});

const smallFiles = ({ fileLines, componentFileLines }: All): Tenet => ({
  id: 'style/small-files',
  says: `A file has at most ${fileLines} lines, or ${componentFileLines} for a \`.tsx\` file`,
  why: 'A longer one holds more than one thing, and each change to one is a risk to the rest',
  how: 'Split it by what it does, not by trimming it',
  check: [lint(maxLines(fileLines), { ignoreTests: true }), lint(maxLines(componentFileLines), { files: COMPONENTS, ignoreTests: true })],
});

const namesSaySomething = ({ nameLetters }: All): Tenet => ({
  id: 'style/names-say-something',
  says: `A name says what a value is, in at least ${nameLetters} letters but for a few common ones (\`id\`, \`to\`, \`ok\`)`,
  why: 'A short one has to be looked up',
  check: lint({
    'id-length': [
      'error',
      {
        min: nameLetters,
        properties: 'never',
        exceptionPatterns: ['^[A-Z]$'], // A single capital is a type parameter.
        exceptions: ['_', 'id', 'ok', 'to', 'at', 'by', 'db', 'ms', 'pr', 'ui', 'fs', 'os', 'vi', 'z'],
      },
    ],
    'unicorn/catch-error-name': 'error',
  }),
  example: {
    'short.ts': `declare const step: (value: unknown) => void;

export const e = 1; // ✗ says nothing
export const id = 1;

export const caught = () => {
  try {
    step(1);
  } catch (problem) { // ✗ an error is called one
    step(problem);
  }
};
`,
  },
});

export const sizeTenets = (sizes: Sizes): Tenet[] => [smallFunctions, smallFiles, namesSaySomething].map((make) => make({ ...STANDARD, ...sizes }));
