import type { Source } from '../../engine/types';

/** A page of React's own guide. */
export const learn = (name: string, page: string): Source => ({ name: `React, ${name}`, url: `https://react.dev/${page}` });
