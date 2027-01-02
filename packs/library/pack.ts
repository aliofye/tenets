import { lines } from '../../checks';
import type { Pack, Source, Tenet } from '../../engine/types';
import { typescript } from '../typescript/pack';
import { exportsUnlisted, filesUnlisted, hostBundled, typesMissing } from './published';
import { changelogMissing, publishTokens } from './releases';

const npm = (field: string): Source => ({
  name: `npm, package.json: ${field}`,
  url: `https://docs.npmjs.com/cli/configuring-npm/package-json#${field.toLowerCase()}`,
});

const tenets: Tenet[] = [
  {
    id: 'library/semantic-versioning',
    says: 'A version follows Semantic Versioning: a change that breaks someone is a new major',
    why: 'Everyone who asked for `^2.1.0` gets the next minor without looking',
    how: 'What is exported is what you promise. Fewer accepted inputs, a new required one, or a newer runtime breaks someone too',
    source: { name: 'Semantic Versioning', url: 'https://semver.org/' },
    review: { changes: /\bexport\b/ },
  },
  {
    id: 'library/changelog',
    says: 'Each version says what changed for whoever uses it, and what to do about it',
    why: 'A list of commits says what you did, not what they must do',
    how: 'Group it: added, changed, deprecated, removed, fixed, security. Put what breaks first',
    source: { name: 'Keep a Changelog', url: 'https://keepachangelog.com/en/1.1.0/' },
    check: changelogMissing(),
    review: { files: ['CHANGELOG.md', '**/package.json'] },
    example: { 'package.json': '{ "name": "orders",\n  "version": "1.2.0" ✗\n}\n', 'CHANGELOG.md': '## 1.1.0\n' },
  },
  {
    id: 'library/exports',
    says: 'A package lists what may be imported from it under `exports`',
    why: 'Every file is otherwise something people rely on, and none can move',
    source: { name: 'Node.js, Package entry points', url: 'https://nodejs.org/api/packages.html#package-entry-points' },
    check: exportsUnlisted(),
    example: { 'package.json': '{ "name": "orders", "main": "./dist/index.js", "types": "./dist/index.d.ts", "files": ["dist"] } // ✗\n' },
  },
  {
    id: 'library/bundled-types',
    says: 'A package brings its own types',
    why: 'Whoever uses it is otherwise without them, or waits for someone else to write them',
    how: 'Set `declaration`, and put `types` first in each entry of `exports`. `bunx publint` tries the result',
    source: [
      { name: 'TypeScript, Publishing', url: 'https://www.typescriptlang.org/docs/handbook/declaration-files/publishing.html' },
      {
        name: 'TypeScript, I’m writing a library',
        url: 'https://www.typescriptlang.org/docs/handbook/modules/guides/choosing-compiler-options.html#im-writing-a-library',
      },
    ],
    check: typesMissing(),
    example: { 'package.json': '{ "name": "orders", "exports": "./dist/index.js", "files": ["dist"] } // ✗\n' },
  },
  {
    id: 'library/files',
    says: 'A package lists the files it is made of under `files`',
    why: 'It otherwise takes all that git does not ignore: tests, notes, and one day a secret',
    how: '`bun pm pack --dry-run` shows what goes in',
    source: npm('files'),
    check: filesUnlisted(),
    example: { 'package.json': '{ "name": "orders", "exports": "./index.ts" } // ✗\n' },
  },
  {
    id: 'library/peer-dependencies',
    says: 'What the app must have one of, such as React, is a peer dependency',
    why: 'The app otherwise gets a second one, and hooks and contexts of the two do not meet',
    how: 'Give the widest range you test with, and keep the version you build with in `devDependencies`',
    source: npm('peerDependencies'),
    check: hostBundled(),
    example: {
      'package.json':
        '{ "name": "orders", "exports": "./index.ts", "files": ["index.ts"],\n  "dependencies": {\n    "react": "^19.0.0", ✗\n    "zod": "^4.0.0"\n  } }\n',
    },
  },
  {
    id: 'library/trusted-publishing',
    says: 'A package is published by CI, with a statement of where it was built, and no token anyone can steal',
    why: 'A stolen token puts a bad version in every app that updates',
    how: 'Set up trusted publishing on npm for the workflow that releases. It adds the provenance by itself. Installing private packages may still need a token: give that step one that only reads',
    source: [
      { name: 'npm, Trusted publishing', url: 'https://docs.npmjs.com/trusted-publishers' },
      { name: 'npm, Generating provenance statements', url: 'https://docs.npmjs.com/generating-provenance-statements' },
    ],
    check: lines({ pattern: publishTokens, files: ['.github'], inTexts: true }),
    review: { files: ['.github'], changes: /publish/ },
    example: {
      '.github/workflows/release.yml': 'run: npm publish\nenv:\n  NODE_AUTH_TOKEN: ${{ secrets.NPM_TOKEN }} # ✗\npermissions:\n  id-token: write\n',
      '.github/workflows/other.yml': 'run: NODE_AUTH_TOKEN="" npm publish --provenance\npermissions:\n  id-token: write\n',
    },
  },
];

export const library = (): Pack => ({
  name: 'library',
  about: 'A package others install: what it exports, promises and ships',
  directory: import.meta.dirname,
  needs: [typescript()],
  tenets,
});
