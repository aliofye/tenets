import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { STACK } from '../stack';
import { guardsOf, withNeeds, withToolFolders } from './project';
import type { Base } from './types';

const names = (stack: Base[]) => stack.map(({ name }) => name);
const TOOLS = names(STACK.filter(({ job }) => job));

describe('stack', () => {
  it('bring what they build on, each once and in order', () => {
    expect(names(withNeeds(['react-web', 'bun']))).toEqual(['architecture', 'git', ...TOOLS, 'typescript', 'react', 'react-web', 'bun']);
  });

  it('can be a project of its own making', () => {
    const own: Base = { name: 'go', about: 'Go', folder: '/nowhere', guards: () => [{ name: 'Vet', keeps: 'Go code is sound', command: ['go', 'vet'] }] };
    const stack = withNeeds([own]);
    expect(names(stack)).toEqual(['architecture', 'git', 'go']);
    expect(guardsOf({ config: { stack: [own] }, stack }).map(({ name }) => name)).toEqual(['Vet']);
  });

  it('add the folders other tools write to the files that keep their names', () => {
    const { generated, names: rules } = withToolFolders({ stack: [], generated: /^gen\// }, ['components/ui']);
    expect(['gen/a.ts', 'web/components/ui/tabs.tsx', 'web/a.ts'].map((file) => generated?.test(file))).toEqual([true, true, false]);
    expect(rules?.kebabCase?.test('web/components/ui/tabs.tsx')).toBe(true);
  });

  it('are named when one is unknown', () => {
    expect(() => withNeeds(['cobol'])).toThrow('Tenets knows no "cobol". It knows architecture, git');
  });

  it('each have a folder of their name, listed, with a guide unless it is a tool', () => {
    const folders = readdirSync(join(import.meta.dirname, '../stack'), { withFileTypes: true }).filter((entry) => entry.isDirectory());
    expect(folders.map(({ name }) => name).toSorted()).toEqual(names(STACK).toSorted());
    expect(STACK.filter(({ folder, job }) => !job && !existsSync(join(folder, 'guide.md')))).toEqual([]);
  });
});
