import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

type Env = Record<string, string | undefined>;

/** Printed before the variables, to tell them from anything the shell's profile prints. */
const MARK = '__TERMINAL_ENV__';

/** The variables in what the shell printed, or null when it did not get as far as printing them. */
export const parseEnv = (printed: string): Env | null => {
  const [, listed] = printed.split(MARK);
  if (!listed) return null;
  return Object.fromEntries(
    listed
      .split('\0')
      .filter((entry) => entry.includes('='))
      .map((entry) => [entry.slice(0, entry.indexOf('=')), entry.slice(entry.indexOf('=') + 1)]),
  );
};

/**
 * The variables a terminal has, or null when the shell can't give them in time. An app opened from Finder gets only the
 * system's own: a PATH without Homebrew or what it installed, and nothing the person's profile sets.
 */
export const terminalEnv = async (shell = process.env.SHELL ?? '/bin/zsh', timeout = 10_000): Promise<Env | null> => {
  // An interactive shell ignores the gentler signal, so a stuck profile would hold the app up for good.
  const limits = { timeout, killSignal: 'SIGKILL' } as const;
  // Dropped: a shell that fails or takes too long is what null says.
  const printed = await promisify(execFile)(shell, ['-ilc', `printf ${MARK}; /usr/bin/env -0`], limits).catch(() => null);
  return printed && parseEnv(printed.stdout);
};
