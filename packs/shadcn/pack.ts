import type { Pack, Tenet } from '../../engine/types';
import { react } from '../react/pack';

/** The folder shadcn writes its components into, by its settings file: `@/components/ui` there is `components/ui`, under whatever folder `@` stands for. */
const componentsFolder = (settings: string): string => (/"ui"\s*:\s*"([^"]+)"/.exec(settings)?.[1] ?? '@/components/ui').replace(/^[@~#][^/]*\//, '');

const tenets: Tenet[] = [
  {
    id: 'shadcn/components-stay-as-written',
    says: "shadcn's components stay as it wrote them",
    why: '`bunx shadcn add` can then bring a newer one without losing anything',
    how: "No reformatting, renaming or tidying of the folder `components.json` names, and parts the app doesn't use yet stay too. To change a look, pass a variant or a `className`, or wrap the component in one of the app's own",
  },
  {
    id: 'shadcn/look-there-first',
    says: 'Use what shadcn has before writing a component',
    why: 'It works from the keyboard and looks like the rest already',
    how: "Look in the app's components first, then in shadcn's registry",
  },
];

export const shadcn = (): Pack => ({
  name: 'shadcn',
  about: "Leaves shadcn's components as it wrote them",
  directory: import.meta.dirname,
  needs: [react()],
  ignores: (read) => {
    const settings = read('components.json');
    return settings === null ? [] : [`**/${componentsFolder(settings)}`];
  },
  tenets,
});
