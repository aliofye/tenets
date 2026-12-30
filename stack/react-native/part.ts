import type { LayerRule, Part } from '../../core/types';

const layers: LayerRule[] = [
  { from: /^mobile\/(components|lib)\//, never: /^mobile\/(features|app)\//, why: 'many features use it, so it knows none of them' },
  {
    from: /^mobile\//,
    never: /^server\//,
    unless: ({ typeOnly }) => typeOnly,
    why: 'the app takes only types from the server, with import type, so no server code reaches it',
  },
  { from: /^mobile\//, never: /^web\//, why: 'the web and mobile apps meet only in shared/' },
];

export const reactNative: Part = {
  name: 'react-native',
  about: 'A React Native app for iOS and Android, built with Expo, in mobile/',
  folder: import.meta.dirname,
  needs: ['react'],
  layers,
  app: {
    scripts: { 'dev:mobile': 'expo start' },
    main: 'index.ts',
    packages: ['expo'],
    // Expo picks the versions of these that work together.
    afterInstall: [['bunx', 'expo', 'install', 'react', 'react-native', 'expo-status-bar', '@types/react']],
  },
  tsconfig: { extends: 'expo/tsconfig.base' },
};
