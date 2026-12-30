import { expect, it } from 'bun:test';
import { aliasesIn, importsOf } from './readImports';

const targets = (source: string, aliases = aliasesIn(null)) => importsOf('web/components/One.ts', source, aliases).map(({ target }) => target);

it('reads every way to import, in either kind of quotes, and not what a comment says', () => {
  const source = [
    "import { one } from './one';",
    'import two from "../two";',
    "import './side.css';",
    "export * from 'three';",
    'import {\n  four,\n} from "./four"',
    "const five = await import('./five');",
    "const six = require('six');",
    "// import { seven } from './seven';",
  ].join('\n');
  expect(targets(source).toSorted()).toEqual([
    'six',
    'three',
    'web/components/five',
    'web/components/four',
    'web/components/one',
    'web/components/side.css',
    'web/two',
  ]);
});

it('tells types from values, and the line it ends on', () => {
  expect(importsOf('a.ts', "import type { A } from 'one';\nimport all, { type B, c as d } from 'two';\nimport * as rest from 'three';")).toEqual([
    { target: 'one', line: 1, typeOnly: true, values: [] },
    { target: 'two', line: 2, typeOnly: false, values: ['default', 'c'] },
    { target: 'three', line: 3, typeOnly: false, values: ['*'] },
  ]);
});

it('follows the short forms of tsconfig.json, or takes @/ for the folder at the top', () => {
  const aliases = aliasesIn('{\n  // Ours\n  "compilerOptions": { "paths": { "~/*": ["./src/*"], }, },\n}');
  expect(targets("import { a } from '~/lib/a';", aliases)).toEqual(['src/lib/a']);
  expect(targets("import { a } from '@/lib/a';")).toEqual(['web/lib/a']);
});
