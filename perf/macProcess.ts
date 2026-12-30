import { spawnSync } from 'node:child_process';

const IN_MB = new Map([
  ['K', 1 / 1024],
  ['M', 1],
  ['G', 1024],
]);

/** The MB in what `footprint` prints: what macOS counts against a process, which it can't be asked to give back. */
export const footprintMb = (said: string): number => {
  const [, size, unit = ''] = /Footprint: ([\d.]+) ([KMG])B/.exec(said) ?? [];
  const inMb = IN_MB.get(unit);
  if (size === undefined || inMb === undefined) throw new Error('macOS did not say what the page holds in memory');
  return Number(size) * inMb;
};

/** The layers in what `heap` prints of a window's process: every window has some, so none means `heap` failed. */
export const layersIn = (said: string): number => {
  const lines = said.split('\n').filter((line) => /\bWKCompositingLayer\b/.test(line));
  if (lines.length === 0) throw new Error('macOS did not say which layers the window holds');
  return lines.reduce((total, line) => total + Number(line.trim().split(/\s+/)[0]), 0);
};

const ran = (command: string, pid: number): string => spawnSync(command, [`${pid}`], { encoding: 'utf8', maxBuffer: 1e9 }).stdout;

export const memoryOf = (pid: number): number => footprintMb(ran('footprint', pid));

export const layersOf = (pid: number): number => layersIn(ran('heap', pid));
