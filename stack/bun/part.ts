import type { Part } from '../../core/types';

export const bun: Part = {
  name: 'bun',
  about: 'A server on Bun with Hono, in server/',
  folder: import.meta.dirname,
  needs: ['typescript'],
  layers: [{ from: /^server\//, never: /^(web|mobile)\//, why: 'the apps call the server, which knows none of them' }],
  app: { scripts: { 'dev:server': 'bun --watch server/main.ts' }, packages: ['hono'], devPackages: ['@types/bun'] },
  tsconfig: { types: ['bun'] },
};
