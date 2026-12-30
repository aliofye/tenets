import { spawnSync } from 'node:child_process';
import { setTimeout as sleep } from 'node:timers/promises';

const askPs = (pid: number, column: string): string => spawnSync('ps', ['-o', `${column}=`, '-p', `${pid}`], { encoding: 'utf8' }).stdout.trim();

/** Seconds of CPU from how `ps` writes them: `1:02.50`, `1:00:02` or `2-01:00:00`. */
export const secondsOf = (time: string): number => {
  const [clock = '', days = '0'] = time.split('-').toReversed();
  return Number(days) * 86_400 + clock.split(':').reduce((total, part) => total * 60 + Number(part), 0);
};

export const cpuSecondsOf = (pid: number): number => secondsOf(askPs(pid, 'time'));

/** What the server holds in memory, and how busy it is with nothing asked of it. */
export const measureServer = async (pid: number): Promise<{ memoryMb: number; idleCpu: number }> => {
  const seconds = 4;
  const before = cpuSecondsOf(pid);
  await sleep(seconds * 1000);
  const idleCpu = ((cpuSecondsOf(pid) - before) / seconds) * 100;
  return { memoryMb: Number(askPs(pid, 'rss')) / 1024, idleCpu };
};
