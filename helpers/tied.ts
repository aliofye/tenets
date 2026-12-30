import { type ChildProcess, spawn } from 'node:child_process';

/**
 * Runs the command and waits. When the input from the app closes, as it does however the app ends, everything the command
 * started is asked to stop, and three seconds later made to; when the command itself ends, so does the rest of it.
 */
const SCRIPT = `exec 3<&0
(cat <&3 >/dev/null; trap '' TERM; kill 0; sleep 3; kill -9 0) &
"$@" 3<&- </dev/null &
wait $!
kill 0`;

type Options = { cwd: string; env: Record<string, string | undefined>; output: number | 'ignore' };

/** Starts a command that never outlives the app, even one that is force quit. */
export const startTied = (command: string[], { cwd, env, output }: Options): ChildProcess =>
  spawn('/bin/sh', ['-c', SCRIPT, 'sh', ...command], { cwd, env, detached: true, stdio: ['pipe', output, output] });

/** Stops a tied command and all it started. */
export const stopTied = (child: ChildProcess): void => {
  child.removeAllListeners('exit');
  child.stdin?.end();
};
