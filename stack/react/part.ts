import type { Part } from '../../core/types';
import { componentProblems } from './checks';

export const react: Part = {
  name: 'react',
  about: 'Rules for components and hooks, wherever they are drawn',
  folder: import.meta.dirname,
  needs: ['typescript'],
  guards: (project) => [{ name: 'Components', keeps: 'A .tsx file holds a component, and no callback does nothing', finds: () => componentProblems(project) }],
  app: { packages: ['react'], devPackages: ['@types/react'] },
};
