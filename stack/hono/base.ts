import { readRepoFile, repoFiles } from '../../core/repoFiles';
import type { Base, LayerRule } from '../../core/types';
import { isModule, serviceAreas } from '../typescript/checks/imports';

const layers: LayerRule[] = [
  {
    from: /^server\/http\/routes\//,
    never: /^(?!server\/http\/|server\/contracts\/|shared\/|server\/util\/refusal$|hono(\/|$)|zod$|server\/.+Service$)/,
    why: "a route only translates HTTP, so the same work can be asked for by a test, a job or a command: move this to the area's service and call that",
  },
  {
    from: /^server\/(?!http\/|main$|main\.ts$)/,
    never: /^server\/http\//,
    why: 'HTTP is one way in, so nothing beneath it may know of it: throw a Refusal or return data, and let the route turn it into an answer',
  },
];

/** A route that calls two areas is deciding how they work together, which is a service's work. */
const mixedRoutes = (): string[] =>
  repoFiles('server/http/routes')
    .filter(isModule)
    .flatMap((file) => {
      const areas = serviceAreas(file, readRepoFile(file));
      return areas.length > 1 ? [`${file} calls ${areas.join(' and ')}: how they work together is a decision, so give it to one service`] : [];
    });

export const hono: Base = {
  name: 'hono',
  about: "The server's HTTP API, built with Hono, in server/http/",
  folder: import.meta.dirname,
  needs: ['bun'],
  packages: ['hono'],
  layers,
  doors: [
    {
      to: 'hono',
      from: ['server/http', 'server/main.ts', 'web/api', 'mobile/api'],
      why: 'the way requests come in may change without what they ask for: keep it to server/http, and to the typed client in web/api or mobile/api',
    },
  ],
  guards: () => [{ name: 'Routes', keeps: 'A route calls one area, and only its services', finds: mixedRoutes }],
};
