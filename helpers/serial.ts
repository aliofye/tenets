import { inBackground } from './background';

/**
 * Ways to keep a read, an await and a write from interleaving with another's. Code that reads shared state, waits
 * (on a file, a query, the network), then writes what it worked out, runs through one of these, keyed by what
 * it reads and writes (an order, a person's settings).
 */

/**
 * Work for one key runs one at a time, in the order it was asked for; work for other keys runs alongside. Each call
 * gets its own work's result or failure, and a failure does not stop the work queued after it.
 */
export const serialQueue = () => {
  const tails = new Map<string, Promise<void>>();
  return async <T>(key: string, work: () => Promise<T>): Promise<T> => {
    const result = (tails.get(key) ?? Promise.resolve()).then(work);
    // Dropped: the queue only waits for the work to settle; its result or failure goes to the caller above.
    const tail = result.then(() => undefined).catch(() => undefined);
    tails.set(key, tail);
    inBackground(
      `The tidying of the queue for ${key}`,
      tail.finally(() => {
        if (tails.get(key) === tail) {
          tails.delete(key);
        }
      }),
    );
    return result;
  };
};

/**
 * Work for one key runs one at a time, and calls made while it runs share a single run after it: what the work reads
 * is never older than the call, and a burst of calls costs two runs, not one each. For work that brings something
 * up to date, such as a cache's refresh, where only the latest run matters.
 */
export const coalescing = () => {
  const running = new Map<string, Promise<void>>();
  const queued = new Map<string, Promise<void>>();
  const run = async (key: string, work: () => Promise<void>): Promise<void> => {
    const next = queued.get(key);
    if (next !== undefined) {
      return next;
    }
    const current = running.get(key);
    if (current !== undefined) {
      const after = current
        // Dropped: the run in progress may fail; the next one goes ahead all the same, and its own failure reaches its callers.
        .catch(() => undefined)
        .then(async () => {
          queued.delete(key);
          return run(key, work);
        });
      queued.set(key, after);
      return after;
    }
    const started = work().finally(() => {
      running.delete(key);
    });
    running.set(key, started);
    return started;
  };
  return run;
};
