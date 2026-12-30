import type { Pack, Tenet } from '../../engine/types';
import { appFolders, appTenets } from '../react/appPack';
import { react } from '../react/pack';

const tenets: Tenet[] = [
  ...appTenets('react-native', 'mobile'),
  {
    id: 'react-native/stylesheet',
    says: 'Styles are in a `StyleSheet.create`, outside the component',
    why: 'The component is then easier to read, and a named style says what it is for',
    source: { name: 'React Native, StyleSheet', url: 'https://reactnative.dev/docs/stylesheet' },
  },
  {
    id: 'react-native/expo-install',
    says: 'A package is added with `bunx expo install`',
    why: 'It picks the version that fits the Expo SDK you have',
    source: { name: 'Expo, Using libraries', url: 'https://docs.expo.dev/workflow/using-libraries/' },
  },
];

export const reactNative = (): Pack => ({
  name: 'react-native',
  about: 'A React Native app for iOS and Android, built with Expo',
  directory: import.meta.dirname,
  needs: [react()],
  folders: appFolders('mobile'),
  tenets,
});
