import { setTimeout as sleep } from 'node:timers/promises';

/** Asks again and again until there is an answer, for at most `seconds`; then it throws with what was missing. */
export const until = async <T>(missing: string, ask: () => T | undefined | Promise<T | undefined>, seconds = 20): Promise<T> => {
  const end = Date.now() + seconds * 1000;
  const again = async (): Promise<T> => {
    const answer = await ask();
    if (answer !== undefined) return answer;
    if (Date.now() > end) throw new Error(missing);
    await sleep(50);
    return again();
  };
  return again();
};
