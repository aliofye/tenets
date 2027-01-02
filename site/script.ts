import { join } from 'node:path';

/** What the page runs, as one file for a browser, where there is no `import.meta.dirname`. It throws when something in it needs more than a browser has. */
export const buildScript = async (outdir?: string) =>
  Bun.build({
    entrypoints: [join(import.meta.dirname, 'client/main.ts')],
    ...(outdir !== undefined && { outdir }),
    minify: true,
    format: 'iife',
    define: { 'import.meta.dirname': '""' },
  });
