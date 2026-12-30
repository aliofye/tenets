import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { STACK } from '../stack';
import { guardsOf, withNeeds, withToolFiles } from './project';
import type { Part } from './types';

const names = (stack: Part[]) => stack.map(({ name }) => name);

describe('stack', () => {
  it('bring what they build on, each once and in order', () => {
    expect(names(withNeeds(['react-web', 'bun']))).toEqual(['git', 'typescript', 'react', 'react-web', 'bun']);
  });

  it('can be a project of its own making', () => {
    const own: Part = { name: 'go', about: 'Go', folder: '/nowhere', guards: () => [{ name: 'Vet', keeps: 'Go code is sound', command: ['go', 'vet'] }] };
    const stack = withNeeds([own]);
    expect(names(stack)).toEqual(['git', 'go']);
    expect(guardsOf({ config: { stack: [own] }, stack }).map(({ name }) => name)).toEqual(['Vet']);
  });

  it('add the files another tool writes to the ones that keep their names', () => {
    const shadcn: Part = { name: 'ui', about: 'Its files', folder: '/nowhere', toolFiles: () => /components\/ui\// };
    const { generated, names: rules } = withToolFiles({ stack: [], generated: /^gen\// }, [shadcn]);
    expect(['gen/a.ts', 'web/components/ui/tabs.tsx', 'web/a.ts'].map((file) => generated?.test(file))).toEqual([true, true, false]);
    expect(rules?.kebabCase?.test('web/components/ui/tabs.tsx')).toBe(true);
  });

  it('are named when one is unknown', () => {
    expect(() => withNeeds(['cobol'])).toThrow('seed knows no "cobol". It knows git, typescript');
  });

  it('each have a folder of their name, listed, with a guide', () => {
    const folders = readdirSync(join(import.meta.dirname, '../stack'), { withFileTypes: true }).filter((entry) => entry.isDirectory());
    expect(folders.map(({ name }) => name).toSorted()).toEqual(names(STACK).toSorted());
    expect(STACK.filter(({ folder }) => !existsSync(join(folder, 'guide.md')))).toEqual([]);
  });
});
