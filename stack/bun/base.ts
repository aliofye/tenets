import type { LayerRule, Base } from '../../core/types';

const layers: LayerRule[] = [
  { from: /^server\//, never: /^(web|mobile)\//, why: 'the apps call the server, which knows none of them' },
  {
    from: /^server\/routes\//,
    never: /^(server\/(store|integrations)\/|node:(fs|child_process))/,
    unless: ({ typeOnly }) => typeOnly,
    why: "a route only translates HTTP: call the area's service, which does the work",
  },
  {
    from: /^server\/(store|integrations)\//,
    never: /^server\/(routes\/|.*Service$)/,
    why: 'it returns plain data to the service that calls it, and knows none of them',
  },
  { from: /^server\/contracts\//, never: /^server\/(?!contracts\/)/, why: 'the contracts are types that stand on their own' },
];

export const bun: Base = {
  name: 'bun',
  about: 'A server on Bun with Hono, in server/',
  folder: import.meta.dirname,
  needs: ['typescript'],
  layers,
};
