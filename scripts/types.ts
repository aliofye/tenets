import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { declarations } from './declarations';

// Writes the types that go with the package. They are committed, since a project installs Tenets from git, where nothing is built.

const FOLDER = 'types';
const made = await declarations(process.cwd());
rmSync(FOLDER, { recursive: true, force: true });
for (const [file, text] of Object.entries(made)) {
  mkdirSync(dirname(join(FOLDER, file)), { recursive: true });
  writeFileSync(join(FOLDER, file), text);
}
console.log(`Wrote ${Object.keys(made).length} files to ${FOLDER}/`);
