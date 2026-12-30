import { defineTenets } from './index';

const TOOLS = ['oxlint', 'oxfmt', 'knip', 'vitest'];

/** Tenets keeps its own rules. */
export default defineTenets({
  stack: ['typescript'],
  layers: [
    { from: /^core\//, never: /^stack\/.+\//, why: 'the core knows no part of the stack: only their list, in stack/index.ts' },
    {
      from: /^stack\/typescript\//,
      never: /^stack\/(?!typescript\/)/,
      why: 'the other parts build on TypeScript, not the other way around: it names its tools, and no more',
    },
  ],
  // Each tool can be replaced by changing its folder alone, so nothing else may say its name.
  doors: TOOLS.map((tool) => ({
    words: new RegExp(`\\b${tool}\\b`),
    from: [`stack/${tool}`, 'stack/index.ts', 'stack/typescript/base.ts', 'oxfmt.config.ts'],
    spokenIn: ['tenets.config.ts'],
    why: `a better tool may take its place: keep what is about ${tool} in stack/${tool}`,
  })),
});
