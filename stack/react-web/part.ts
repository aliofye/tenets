import { existsSync } from 'node:fs';
import type { LayerRule, Part } from '../../core/types';

const layers: LayerRule[] = [
  { from: /^web\/(components|lib)\//, never: /^web\/(features|app)\//, why: 'many features use it, so it knows none of them' },
  {
    from: /^web\//,
    never: /^server\//,
    unless: ({ typeOnly }) => typeOnly,
    why: 'the browser takes only types from the server, with import type, so no server code reaches it',
  },
  { from: /^web\//, never: /^mobile\//, why: 'the web and mobile apps meet only in shared/' },
];

export const reactWeb: Part = {
  name: 'react-web',
  about: 'A React app for the browser, built with Vite, in web/',
  folder: import.meta.dirname,
  needs: ['react'],
  layers,
  app: {
    scripts: { 'dev:web': 'vite', 'build:web': 'vite build' },
    packages: ['react-dom'],
    devPackages: ['vite', '@vitejs/plugin-react', '@types/react-dom', '@testing-library/react', 'happy-dom'],
  },
  // shadcn's settings file says the project uses it.
  toolFiles: () => (existsSync('components.json') ? /(^|\/)components\/ui\// : null),
  tsconfig: { types: ['vite/client'] },
};
