import type { Base } from '../core/types';
import { architecture } from './architecture/base';
import { bun } from './bun/base';
import { drizzle } from './drizzle/base';
import { git } from './git/base';
import { reactNative } from './react-native/base';
import { reactWeb } from './react-web/base';
import { react } from './react/base';
import { shadcn } from './shadcn/base';
import { typescript } from './typescript/base';

/** Every base seed knows. To add one, make its folder and list it here. */
export const STACK: Base[] = [architecture, git, typescript, react, reactWeb, reactNative, shadcn, bun, drizzle];
