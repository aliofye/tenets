import type { Base, LayerRule } from '../../core/types';

const layers: LayerRule[] = [
  { from: /^server\//, never: /^(web|mobile)\//, why: 'the server outlives any app that calls it, so it knows none of them' },
  {
    from: /^server\/(store|integrations)\//,
    never: /^server\/.*Service$/,
    why: 'details depend on decisions, never the other way around: return plain data to the service that calls it',
  },
  {
    from: /^server\/integrations\//,
    never: /^server\/(?!integrations\/|contracts\/|util\/)/,
    why: 'an adapter speaks to one outside system and knows nothing of what the app does with it: take what it needs as an argument',
  },
  {
    from: /^server\/contracts\//,
    never: /^(server\/(?!contracts\/)|web\/|mobile\/)/,
    why: 'both sides build on the contracts, so a contract that depends on one side ties the other to it',
  },
];

export const bun: Base = {
  name: 'bun',
  about: 'A server on Bun, in server/',
  folder: import.meta.dirname,
  needs: ['typescript'],
  layers,
  doors: [
    {
      to: 'node:child_process',
      from: ['server/integrations', 'scripts', 'desktop', '*.config.ts'],
      why: 'another program is an outside system, with its own failures and versions: add what you need to its folder in server/integrations, named for what the app wants',
    },
  ],
};
