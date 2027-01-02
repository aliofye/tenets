import { basename, dirname } from 'node:path';
import type { Repo } from '../../engine/types';

/** The names Next.js reads in `app/`. Any other file there is the project's own. */
const NEXT =
  /^(?:page|layout|template|loading|error|global-error|not-found|global-not-found|default|forbidden|unauthorized|route|icon|apple-icon|opengraph-image|twitter-image)\d*\./;

/** The frameworks that read a page's address from the name of its file, and which files those are, from the app's own folder. */
const ROUTERS: { packages: RegExp; isPage: (file: string) => boolean }[] = [
  { packages: /^next$/, isPage: (file) => /^(?:src\/)?pages\//.test(file) || (/^(?:src\/)?app\//.test(file) && NEXT.test(basename(file))) },
  { packages: /^expo-router$/, isPage: (file) => /^(?:src\/)?app\//.test(file) },
  { packages: /^@tanstack\/(?:react-router|react-start)$/, isPage: (file) => /^(?:src\/|app\/)?routes\//.test(file) },
  { packages: /^@(?:react-router|remix-run)\/dev$/, isPage: (file) => /^app\/(?:routes\/|(?:root|entry\.(?:client|server))\.)/.test(file) },
];

const packagesOf = (text: string): string[] => {
  const blocks = [...text.matchAll(/"(?:d|devD|peerD)ependencies"\s*:\s*\{(?<block>[^}]*)\}/g)].map(([, block = '']) => block);
  return blocks.flatMap((block) => [...block.matchAll(/"(?<name>[^"]+)"\s*:/g)].map(([, name = '']) => name));
};

/** The pages a framework finds by the name of their file, which the project then can't choose. Each app goes by its own package.json. */
export const routedPages = (repo: Repo): ((file: string) => boolean) => {
  const apps = repo.files
    .filter((file) => basename(file) === 'package.json')
    .map((file) => ({ folder: dirname(file) === '.' ? '' : `${dirname(file)}/`, packages: packagesOf(repo.read(file) ?? '') }))
    .toSorted((one, other) => other.folder.length - one.folder.length);
  return (file) => {
    const app = apps.find(({ folder }) => file.startsWith(folder));
    if (!app) {
      return false;
    }
    const own = file.slice(app.folder.length);
    return ROUTERS.some(({ packages, isPage }) => isPage(own) && app.packages.some((name) => packages.test(name)));
  };
};
