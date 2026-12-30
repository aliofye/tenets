import type { LayerRule, Base } from '../../core/types';

const layers: LayerRule[] = [
  { from: /^mobile\/(components|lib)\//, never: /^mobile\/(features|app)\//, why: 'many features use it, so it knows none of them' },
  {
    from: /^mobile\//,
    never: /^server\//,
    unless: ({ typeOnly }) => typeOnly,
    why: 'the app takes only types from the server, with import type, so no server code reaches it',
  },
  { from: /^mobile\//, never: /^web\//, why: 'the web and mobile apps meet only in shared/' },
  {
    from: /^mobile\/(features|app|components)\/(?!.*components\/ui\/).*\.tsx$/,
    never: /^(mobile\/api(\/|$)|@\/api(\/|$)|@tanstack\/react-query$)/,
    unless: ({ typeOnly, target, values }) =>
      typeOnly || values.length === 0 || (target === '@tanstack/react-query' && !values.some((name) => name.startsWith('use'))),
    why: 'a component draws: its data and calls live in a use*.ts hook beside it',
  },
];

export const reactNative: Base = {
  name: 'react-native',
  about: 'A React Native app for iOS and Android, built with Expo, in mobile/',
  folder: import.meta.dirname,
  needs: ['react'],
  layers,
};
