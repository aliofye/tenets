import type { LayerRule, Base } from '../../core/types';

const layers: LayerRule[] = [
  { from: /^web\/(components|lib)\//, never: /^web\/(features|app)\//, why: 'many features use it, so it knows none of them' },
  {
    from: /^web\//,
    never: /^server\//,
    unless: ({ typeOnly }) => typeOnly,
    why: 'the browser takes only types from the server, with import type, so no server code reaches it',
  },
  { from: /^web\//, never: /^mobile\//, why: 'the web and mobile apps meet only in shared/' },
  {
    from: /^web\/(features|app|components)\/(?!.*components\/ui\/).*\.tsx$/,
    never: /^(web\/api(\/|$)|@\/api(\/|$)|@tanstack\/react-query$)/,
    unless: ({ typeOnly, target, values }) =>
      typeOnly || values.length === 0 || (target === '@tanstack/react-query' && !values.some((name) => name.startsWith('use'))),
    why: 'a component draws: its data and calls live in a use*.ts hook beside it',
  },
];

export const reactWeb: Base = {
  name: 'react-web',
  about: 'A React app for the browser, built with Vite, in web/',
  folder: import.meta.dirname,
  needs: ['react'],
  layers,
};
