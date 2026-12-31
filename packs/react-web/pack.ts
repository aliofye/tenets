import type { Pack } from '../../engine/types';
import { accessibility } from '../accessibility/pack';
import { appFolders, appTenets } from '../react/appPack';
import { react } from '../react/pack';

export const reactWeb = (): Pack => ({
  name: 'react-web',
  about: 'A React app for the browser, served and built by Bun',
  directory: import.meta.dirname,
  needs: [react(), accessibility()],
  folders: appFolders('web'),
  tenets: appTenets('react-web', 'web'),
});
