import type { Base } from '../../core/types';

export const electrobun: Base = {
  name: 'electrobun',
  about: 'A desktop app with its own window, built with Electrobun, in desktop/',
  folder: import.meta.dirname,
  needs: ['typescript'],
  packages: ['electrobun'],
  files: ['desktop/electrobun.config.ts', 'electrobun.config.ts'],
  doors: [
    {
      to: 'electrobun',
      from: ['desktop'],
      why: 'the pages must also work in a browser, and the server without a window: ask the desktop app for it, or do without',
    },
  ],
  apart: [
    {
      folder: 'desktop',
      from: ['server', 'web'],
      why: 'the window runs the built app and opens its page, as a person could by hand, so either can change or break without the other: use its address',
    },
  ],
  layers: [
    {
      from: /^(server|web|shared|mobile)\//,
      never: /^desktop\//,
      why: 'the app runs without its desktop window, so it can know nothing of it: what both need belongs in shared/',
    },
  ],
};
