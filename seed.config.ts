import { defineSeed } from './index';

/** Seed keeps its own rules. */
export default defineSeed({
  stack: ['typescript'],
  layers: [
    { from: /^core\//, never: /^stack\/.+\//, why: 'the core knows no part of the stack: only their list, in stack/index.ts' },
    {
      from: /^stack\/typescript\//,
      never: /^stack\/(?!typescript\/)/,
      why: 'the other parts build on TypeScript, not the other way around',
    },
  ],
});
