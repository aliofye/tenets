import type { Base } from './types';

/** The folders in the project that tools of its stack write. */
export const toolFoldersIn = (root: string, stack: Base[]): string[] => stack.flatMap(({ toolFolders }) => toolFolders?.(root) ?? []);
