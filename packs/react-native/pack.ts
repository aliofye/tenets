import { command, importing, lint } from '../../checks';
import type { Check, Pack, Tenet } from '../../engine/types';
import { appFolders, appTenets } from '../react/appPack';
import { react } from '../react/pack';

/** Expo knows which version of each package goes with its SDK. A project without it yet has nothing to ask. */
const expoVersions: Check = {
  slow: true,
  finds: async (repo) => (/"expo"\s*:/.test(repo.read('package.json') ?? '') ? command(['bunx', 'expo', 'install', '--check']).finds(repo) : []),
};

const tenets: Tenet[] = [
  ...appTenets('react-native', 'mobile'),
  {
    id: 'react-native/stylesheet',
    says: 'Styles are in a `StyleSheet.create`, outside the component',
    why: 'The component is then easier to read, and a named style says what it is for',
    source: { name: 'React Native, StyleSheet', url: 'https://reactnative.dev/docs/stylesheet' },
    how: 'A value worked out while rendering goes beside it: `style={[styles.bar, { width }]}`',
    check: lint({ 'tenets/no-inline-styles': 'error' }, { files: importing('react-native'), ignoreTests: true }),
    example: {
      'src/Bar.tsx': `import { View } from 'react-native';

declare const styles: { bar: object };

export const Bar = () => <View style={{ height: 4 }} />; // ✗
export const Fine = ({ width }: { width: number }) => <View style={[styles.bar, { width }]} />;
`,
    },
  },
  {
    id: 'react-native/expo-install',
    says: 'A package is added with `bunx expo install`',
    why: 'It picks the version that fits the Expo SDK you have',
    source: { name: 'Expo, Using libraries', url: 'https://docs.expo.dev/workflow/using-libraries/' },
    check: expoVersions,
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
