import type { Part } from '../core/types';
import { bun } from './bun/part';
import { git } from './git/part';
import { reactNative } from './react-native/part';
import { reactWeb } from './react-web/part';
import { react } from './react/part';
import { typescript } from './typescript/part';

/** Every part seed knows. To add one, make its folder and list it here. */
export const STACK: Part[] = [git, typescript, react, reactWeb, reactNative, bun];
