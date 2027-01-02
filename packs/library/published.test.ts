import { expect, it } from 'bun:test';
import type { Check, Files, Repo } from '../../engine/types';
import { exportsUnlisted, filesUnlisted, hostBundled, typesMissing } from './published';

const foundIn = async (check: Check, files: Files) => {
  const repo = { files: Object.keys(files), read: (file: string) => files[file] ?? null, isIgnored: () => false };
  const found = await check.finds(repo as unknown as Repo);
  return found.map(({ file, line }) => `${file ?? ''}:${line ?? 0}`);
};
const manifest = (more: object) => ({ 'package.json': JSON.stringify({ name: 'orders', ...more }) });

it('asks nothing of a private package, or one without a name', async () => {
  const checks = [exportsUnlisted(), filesUnlisted(), typesMissing()];
  expect(await Promise.all(checks.map(async (check) => foundIn(check, manifest({ private: true }))))).toEqual([[], [], []]);
  expect(await Promise.all(checks.map(async (check) => foundIn(check, { 'package.json': '{}' })))).toEqual([[], [], []]);
});

it('looks at the packages of a workspace, and not at those of tests', async () => {
  const files = { ...manifest({ private: true }), 'packages/a/package.json': '{ "name": "a" }', 'tests/b/package.json': '{ "name": "b" }' };
  expect(await foundIn(filesUnlisted(), files)).toEqual(['packages/a/package.json:1']);
});

it('wants exports, unless the package is only a command', async () => {
  expect(await foundIn(exportsUnlisted(), manifest({ main: 'index.js' }))).toEqual(['package.json:1']);
  expect(await foundIn(exportsUnlisted(), manifest({ exports: './index.js' }))).toEqual([]);
  expect(await foundIn(exportsUnlisted(), manifest({ bin: 'cli.js' }))).toEqual([]);
});

it('wants files, or a list of what stays out', async () => {
  expect(await foundIn(filesUnlisted(), manifest({}))).toEqual(['package.json:1']);
  expect(await foundIn(filesUnlisted(), manifest({ files: ['dist'] }))).toEqual([]);
  expect(await foundIn(filesUnlisted(), { ...manifest({}), '.npmignore': 'src' })).toEqual([]);
});

it('wants types that are named, or that the build writes', async () => {
  const built = manifest({ exports: './dist/index.js' });
  expect(await foundIn(typesMissing(), built)).toEqual(['package.json:1']);
  expect(await foundIn(typesMissing(), manifest({ types: './index.d.ts' }))).toEqual([]);
  expect(await foundIn(typesMissing(), manifest({ exports: { '.': { types: './a.d.ts', default: './a.js' } } }))).toEqual([]);
  expect(await foundIn(typesMissing(), { ...built, 'tsconfig.json': '{ "compilerOptions": { "declaration": true } }' })).toEqual([]);
});

it('finds React among the dependencies, on its own line there', async () => {
  const text = '{ "name": "orders",\n  "devDependencies": {\n    "react": "19" },\n  "dependencies": {\n    "react": "19",\n    "zod": "4" } }';
  expect(await foundIn(hostBundled(), { 'package.json': text })).toEqual(['package.json:5']);
  expect(await foundIn(hostBundled(), manifest({ peerDependencies: { react: '19' } }))).toEqual([]);
});
