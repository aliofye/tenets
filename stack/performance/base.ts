import type { Base } from '../../core/types';

export const performance: Base = {
  name: 'performance',
  about: 'Budgets for what a web app costs: loading, memory, CPU and what pages leave behind',
  folder: import.meta.dirname,
  needs: ['typescript'],
};
