import { lint } from '../../checks';
import type { Pack, Tenet } from '../../engine/types';
import { appFolders, appTenets } from '../react/appPack';
import { react } from '../react/pack';

const tenets: Tenet[] = [
  ...appTenets('react-native', 'mobile'),
  {
    id: 'react-native/styles-at-the-bottom',
    says: "Styles sit at the bottom of a component's file, in one `StyleSheet.create`",
    why: 'What the component does comes first, and its styles are read only once it is drawn',
    check: lint(
      {
        'no-use-before-define': ['error', { functions: true, classes: true, variables: false }],
        'react/style-prop-object': ['error', { allow: ['StatusBar'] }], // Expo's takes a word, such as "auto".
      },
      { files: ['{mobile}'] },
    ),
    example: {
      '{mobile}/Bar.tsx': `declare const StatusBar: (props: { style: string }) => object;
declare const Text: (props: { style: string }) => object;

export const Bar = () => <StatusBar style="auto" />;
export const Styled = () => <Text style={styles.text} />;
export const Wrong = () => <Text style="red" />; // ✗
export const early = new Later(); // ✗
export class Later {}

const styles = { text: 'red' };
`,
    },
  },
  {
    id: 'react-native/native-packages-through-expo',
    says: 'A package that has native code is added with `bunx expo install`',
    why: 'It picks the version that fits the one of Expo you have',
  },
  {
    id: 'react-native/test-the-logic',
    says: 'Tests cover the logic in `.ts` files',
    why: "Vitest can't draw React Native components",
    how: 'Add `jest-expo` if you want to test those',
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
