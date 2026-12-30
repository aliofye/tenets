import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Base } from '../../core/types';

/** The folder shadcn writes its components into, by its settings file: `@/components/ui` there is `components/ui`, under whatever folder `@` stands for. */
export const componentsFolder = (settings: string): string => (/"ui"\s*:\s*"([^"]+)"/.exec(settings)?.[1] ?? '@/components/ui').replace(/^[@~#][^/]*\//, '');

export const shadcn: Base = {
  name: 'shadcn',
  about: "Leaves shadcn's components as it wrote them",
  folder: import.meta.dirname,
  needs: ['react'],
  toolFolders: (root) => {
    const file = join(root, 'components.json');
    return existsSync(file) ? [componentsFolder(readFileSync(file, 'utf8'))] : [];
  },
};
