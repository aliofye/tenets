import type { LayerRule, Base } from '../../core/types';

const layers: LayerRule[] = [
  {
    from: /^mobile\/(components|lib)\//,
    never: /^mobile\/(features|app)\//,
    why: 'many features use it, so one of them must not be able to break it for the rest: pass in what it needs as props or arguments',
  },
  {
    from: /^mobile\//,
    never: /^server\//,
    unless: ({ typeOnly, target }) => typeOnly && /^server\/(contracts\/|http\/app$)/.test(target),
    why: "the contract is all the two sides share, so the server can change the rest freely: take types from server/contracts or the API's own type, with import type",
  },
  { from: /^mobile\//, never: /^web\//, why: 'the web and mobile apps meet only in shared/' },
  {
    from: /^mobile\/(features|app|components)\/(?!.*components\/ui\/).*\.tsx$/,
    never: /^(mobile\/api(\/|$)|@tanstack\/react-query$)/,
    unless: ({ typeOnly, target, values }) =>
      typeOnly || values.length === 0 || (target === '@tanstack/react-query' && !values.some((name) => name.startsWith('use'))),
    why: 'what a component shows and where that comes from change for different reasons: put its data and calls in a use*.ts hook beside it',
  },
];

export const reactNative: Base = {
  name: 'react-native',
  about: 'A React Native app for iOS and Android, built with Expo, in mobile/',
  folder: import.meta.dirname,
  needs: ['react'],
  layers,
};
