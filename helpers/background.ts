/**
 * Lets work go on with nobody waiting on it. A failure is logged: a promise that fails with nothing to catch it stops
 * the whole server, so the server never drops one with `void` (the no-void lint rule).
 */
export const inBackground = (what: string, work: Promise<unknown>): void => {
  work.catch((error: unknown) => {
    console.warn(`${what} failed:`, error instanceof Error ? error.message : error);
  });
};
